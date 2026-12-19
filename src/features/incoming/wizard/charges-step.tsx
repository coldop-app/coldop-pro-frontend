import { useEffect, useMemo } from 'react'
import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { useThekedarLedgers } from '@/features/incoming/hooks/use-thekedar-ledgers'
import {
  chargeAmount,
  chargeRateUnitLabel,
  lotTotalsFromQuantities,
} from '@/features/incoming/wizard/charge-amount'
import { ChargeSelectList } from '@/features/incoming/wizard/charge-select-list'
import {
  applyChargeSelection,
  applyChargeThekedar,
} from '@/features/incoming/wizard/charges-form'
import { incomingWizardFormOptions } from '@/features/incoming/wizard/options'
import type { SelectableCharge } from '@/features/incoming/wizard/sample-charges'
import { chargesStepSchema } from '@/features/incoming/wizard/schema'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { zodGroupValidator } from '@/features/incoming/wizard/zod-validator'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

export const ChargesStep = withForm({
  ...incomingWizardFormOptions,
  props: {
    onNext: () => {},
  },
  render: function ChargesStepRender({ form, onNext }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(organizationId)
    const thekedarsQuery = useThekedarLedgers(organizationId)
    const thekedarOptions = useMemo(
      () =>
        (thekedarsQuery.data ?? []).map((ledger) => ({
          value: ledger.id,
          label: ledger.name,
        })),
      [thekedarsQuery.data],
    )
    const incomingCharges = useMemo(
      () =>
        (chargesQuery.data ?? []).filter(
          (charge) => charge.category === 'INCOMING' && charge.status === 'active',
        ),
      [chargesQuery.data],
    )
    const chargesLoaded = chargesQuery.isSuccess
    const incomingIds = useMemo(
      () => new Set(incomingCharges.map((charge) => charge.id)),
      [incomingCharges],
    )

    // Drop ids that are no longer active INCOMING charges (e.g. restored from an old draft).
    // Wait for the list: an empty pre-load set would wipe the restored selection.
    useEffect(() => {
      if (!chargesLoaded) return
      const current = form.getFieldValue('charges')
      const nextIds = current.selectedIds.filter((id) => incomingIds.has(id))
      if (nextIds.length !== current.selectedIds.length) {
        form.setFieldValue('charges', applyChargeSelection(current, nextIds))
      }
    }, [form, incomingIds, chargesLoaded])

    /**
     * Selecting a charge also marks it for recovery from the farmer (the usual case);
     * deselecting removes it. Step 3 can then un-mark any of them.
     */
    const handleSelectionChange = (nextIds: string[]) => {
      const current = form.getFieldValue('charges')
      const previousIds = current.selectedIds
      const added = nextIds.filter((id) => !previousIds.includes(id))
      const nextSet = new Set(nextIds)
      const recovery = form
        .getFieldValue('farmerBilling.selectedIds')
        .filter((id) => nextSet.has(id))
      form.setFieldValue('charges', applyChargeSelection(current, nextIds))
      form.setFieldValue('farmerBilling.selectedIds', [...recovery, ...added])
    }

    const handleThekedarChange = (chargeId: string, ledgerId: string | null) => {
      form.setFieldValue(
        'charges',
        applyChargeThekedar(form.getFieldValue('charges'), chargeId, ledgerId),
      )
    }

    return (
      <form.Subscribe selector={(state) => state.values.gatePass.quantities}>
        {(quantities) => {
          const totals = lotTotalsFromQuantities(quantities)
          const items: SelectableCharge[] = incomingCharges.map((charge) => {
            const computed = chargeAmount(charge.rate, charge.rateUnit, totals)
            return {
              id: charge.id,
              label: charge.activity,
              description: chargeCategoryLabels[charge.category],
              rate: charge.rate,
              unit: chargeRateUnitLabel(charge.rateUnit),
              category: charge.category,
              amount: computed.amount,
            }
          })

          return (
            <form.FormGroup
              name="charges"
              validators={{ onDynamic: zodGroupValidator(chargesStepSchema) }}
              onGroupSubmit={onNext}
              onGroupSubmitInvalid={focusFirstInvalid}
            >
              {(group) => (
                <form
                  id="incoming-charges-step"
                  noValidate
                  className="space-y-5"
                  onSubmit={submitWith(() => group.handleSubmit())}
                >
                  <FieldSet>
                    <FieldLegend className="font-heading text-base font-semibold">
                      Select labour charges
                    </FieldLegend>
                    <FieldDescription>
                      Apply organization labour charges and choose the thekedar paid for each
                      selected charge. You can continue without selecting any. On the next step
                      you choose which of these to recover from the farmer.
                    </FieldDescription>
                  </FieldSet>

                  <form.Subscribe selector={(state) => state.values.charges}>
                    {(charges) =>
                      chargesQuery.isPending ? (
                        <div className="space-y-2.5" aria-busy="true" aria-label="Loading charges">
                          {['a', 'b', 'c'].map((key) => (
                            <Skeleton key={key} className="h-16 w-full rounded-2xl" />
                          ))}
                        </div>
                      ) : chargesQuery.isError ? (
                        <p role="alert" className="text-destructive text-sm">
                          Could not load labour charges. Go back and try again, or continue without
                          charges.
                        </p>
                      ) : incomingCharges.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No active incoming charges are configured for this cold storage. You can
                          add them in Settings → Preferences, or continue without charges.
                        </p>
                      ) : (
                        <ChargeSelectList
                          items={items}
                          selectedIds={charges.selectedIds.filter((id) => incomingIds.has(id))}
                          onChange={handleSelectionChange}
                          emptyHint="No labour charges selected — you can continue."
                          thekedar={{
                            options: thekedarOptions,
                            values: charges.thekedarByChargeId,
                            onChange: handleThekedarChange,
                            loading: thekedarsQuery.isPending,
                            emptyHint:
                              thekedarsQuery.isSuccess && thekedarOptions.length === 0
                                ? 'No thekedar ledgers found. Create a ledger under Sundry Creditors first.'
                                : undefined,
                            errors: Object.fromEntries(
                              charges.selectedIds.map((chargeId) => [
                                chargeId,
                                charges.thekedarByChargeId[chargeId]
                                  ? null
                                  : 'Select a labour thekedar for this charge.',
                              ]),
                            ),
                          }}
                        />
                      )
                    }
                  </form.Subscribe>

                  <div className="hidden" aria-hidden>
                    <button type="submit" disabled={group.state.meta.isSubmitting}>
                      Next
                    </button>
                  </div>
                </form>
              )}
            </form.FormGroup>
          )
        }}
      </form.Subscribe>
    )
  },
})
