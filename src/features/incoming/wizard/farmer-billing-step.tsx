import { useEffect, useMemo } from 'react'
import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/field'
import {
  chargeAmount,
  chargeRateUnitLabel,
  lotTotalsFromQuantities,
} from '@/features/incoming/wizard/charge-amount'
import { ChargeSelectList } from '@/features/incoming/wizard/charge-select-list'
import { incomingWizardFormOptions } from '@/features/incoming/wizard/options'
import type { SelectableCharge } from '@/features/incoming/wizard/sample-charges'
import { farmerBillingStepSchema } from '@/features/incoming/wizard/schema'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { zodGroupValidator } from '@/features/incoming/wizard/zod-validator'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

/**
 * Step 3: recover a subset of Step 2 labour charges from the farmer.
 * Deselected charges are borne by the store.
 */
export const FarmerBillingStep = withForm({
  ...incomingWizardFormOptions,
  props: {
    onNext: () => {},
  },
  render: function FarmerBillingStepRender({ form, onNext }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(organizationId)
    const chargesLoaded = chargesQuery.isSuccess
    const incomingById = useMemo(() => {
      const map = new Map(
        (chargesQuery.data ?? [])
          .filter((charge) => charge.category === 'INCOMING' && charge.status === 'active')
          .map((charge) => [charge.id, charge] as const),
      )
      return map
    }, [chargesQuery.data])

    // Only prune ids that are no longer labour charges. Never re-select anything here:
    // an empty selection means the store bears every labour charge, and must survive remounts.
    useEffect(() => {
      if (!chargesLoaded) return
      const labourSet = new Set(
        form.getFieldValue('charges.selectedIds').filter((id) => incomingById.has(id)),
      )
      const selected = form.getFieldValue('farmerBilling.selectedIds')
      const pruned = selected.filter((id) => labourSet.has(id))
      if (pruned.length !== selected.length) {
        form.setFieldValue('farmerBilling.selectedIds', pruned)
      }
    }, [form, incomingById, chargesLoaded])

    return (
      <form.Subscribe
        selector={(state) => ({
          labourIds: state.values.charges.selectedIds,
          quantities: state.values.gatePass.quantities,
        })}
      >
        {({ labourIds, quantities }) => {
          const recoverableIds = labourIds.filter((id) => incomingById.has(id))
          const recoverableIdSet = new Set(recoverableIds)
          const totals = lotTotalsFromQuantities(quantities)
          const items: SelectableCharge[] = recoverableIds.flatMap((id) => {
            const charge = incomingById.get(id)
            if (!charge) return []
            const computed = chargeAmount(charge.rate, charge.rateUnit, totals)
            return [
              {
                id: charge.id,
                label: charge.activity,
                description: 'Paid to labour — recover from farmer if selected',
                rate: charge.rate,
                unit: chargeRateUnitLabel(charge.rateUnit),
                category: charge.category,
                amount: computed.amount,
              },
            ]
          })

          return (
            <form.FormGroup
              name="farmerBilling"
              validators={{ onDynamic: zodGroupValidator(farmerBillingStepSchema) }}
              onGroupSubmit={onNext}
              onGroupSubmitInvalid={focusFirstInvalid}
            >
              {(group) => (
                <form
                  id="incoming-farmer-billing-step"
                  noValidate
                  className="space-y-5"
                  onSubmit={submitWith(() => group.handleSubmit())}
                >
                  <FieldSet>
                    <FieldLegend className="font-heading text-base font-semibold">
                      Recover from farmer
                    </FieldLegend>
                    <FieldDescription>
                      Choose which labour charges the store should recover from this farmer. Charges
                      you deselect stay store-borne. Default on-inward rent still applies
                      automatically.
                    </FieldDescription>
                  </FieldSet>

                  <form.Field name="farmerBilling.selectedIds">
                    {(field) =>
                      recoverableIds.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No labour charges were selected in the previous step. You can continue —
                          default rent still applies.
                        </p>
                      ) : (
                        <ChargeSelectList
                          items={items}
                          selectedIds={field.state.value.filter((id) => recoverableIdSet.has(id))}
                          onChange={field.handleChange}
                          emptyHint="No charges selected for recovery — the store bears all labour costs."
                        />
                      )
                    }
                  </form.Field>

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
