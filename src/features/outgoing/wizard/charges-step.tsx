import { useEffect, useMemo } from 'react'
import { FieldDescription, FieldError, FieldLegend, FieldSet } from '@/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { formatInr } from '@/features/finances/shared/format-currency'
import { useThekedarLedgers } from '@/features/incoming/hooks/use-thekedar-ledgers'
import {
  chargeAmount,
  chargeRateUnitLabel,
} from '@/features/incoming/wizard/charge-amount'
import { ChargeSelectList } from '@/features/incoming/wizard/charge-select-list'
import { totalsFromAllocations } from '@/features/outgoing/utils/allocation-totals'
import { outgoingWizardFormOptions } from '@/features/outgoing/wizard/options'
import type { SelectableCharge } from '@/features/incoming/wizard/sample-charges'
import { chargesStepSchema } from '@/features/outgoing/wizard/schema'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { zodGroupValidator } from '@/features/incoming/wizard/zod-validator'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

export const OutgoingChargesStep = withForm({
  ...outgoingWizardFormOptions,
  props: {
    onNext: () => {},
  },
  render: function OutgoingChargesStepRender({ form, onNext }) {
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
    const outgoingCharges = useMemo(
      () =>
        (chargesQuery.data ?? []).filter(
          (charge) => charge.category === 'OUTGOING' && charge.status === 'active',
        ),
      [chargesQuery.data],
    )
    const chargesLoaded = chargesQuery.isSuccess
    const outgoingIds = useMemo(
      () => new Set(outgoingCharges.map((charge) => charge.id)),
      [outgoingCharges],
    )

    // Drop ids that are no longer active INCOMING charges (e.g. restored from an old draft).
    // Wait for the list: an empty pre-load set would wipe the restored selection.
    useEffect(() => {
      if (!chargesLoaded) return
      const selected = form.getFieldValue('charges.selectedIds')
      const next = selected.filter((id) => outgoingIds.has(id))
      if (next.length !== selected.length) {
        form.setFieldValue('charges.selectedIds', next)
      }
    }, [form, outgoingIds, chargesLoaded])

    /**
     * Selecting a charge also marks it for recovery from the farmer (the usual case);
     * deselecting removes it. Step 3 can then un-mark any of them.
     */
    const handleSelectionChange = (nextIds: string[]) => {
      const previousIds = form.getFieldValue('charges.selectedIds')
      const added = nextIds.filter((id) => !previousIds.includes(id))
      const nextSet = new Set(nextIds)
      const recovery = form
        .getFieldValue('farmerBilling.selectedIds')
        .filter((id) => nextSet.has(id))
      form.setFieldValue('charges.selectedIds', nextIds)
      form.setFieldValue('farmerBilling.selectedIds', [...recovery, ...added])
    }

    return (
      <form.Subscribe selector={(state) => state.values.outgoingDetails.allocations}>
        {(allocations) => {
          const totals = totalsFromAllocations(allocations)
          const items: SelectableCharge[] = outgoingCharges.map((charge) => {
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
                  id="outgoing-charges-step"
                  noValidate
                  className="space-y-5"
                  onSubmit={submitWith(() => group.handleSubmit())}
                >
                  <FieldSet>
                    <FieldLegend className="font-heading text-base font-semibold">
                      Select labour charges
                    </FieldLegend>
                    <FieldDescription>
                      Apply organization labour charges paid to a thekedar on this outgoing gate pass. You can
                      continue without selecting any. On the next step you choose which of these to
                      recover from the farmer.
                    </FieldDescription>
                  </FieldSet>

                  <form.Field name="charges.selectedIds">
                    {(field) =>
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
                      ) : outgoingCharges.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No active outgoing charges are configured for this cold storage. You can
                          add them in Settings → Preferences, or continue without charges.
                        </p>
                      ) : (
                        <ChargeSelectList
                          items={items}
                          selectedIds={field.state.value.filter((id) => outgoingIds.has(id))}
                          onChange={handleSelectionChange}
                          emptyHint="No labour charges selected — you can continue."
                        />
                      )
                    }
                  </form.Field>

                  <form.Subscribe selector={(state) => state.values.charges.selectedIds}>
                    {(selectedIds) =>
                      selectedIds.length > 0 ? (
                        <form.Field name="charges.labourThekedarLedgerId">
                          {(field) => {
                            const error: unknown = field.state.meta.errors[0]
                            const message =
                              typeof error === 'string'
                                ? error
                                : error && typeof error === 'object' && 'message' in error
                                  ? String((error as { message: unknown }).message)
                                  : null
                            return (
                              <div className="flex flex-col gap-3">
                                <label
                                  htmlFor="outgoing-labour-thekedar-ledger"
                                  className="text-sm font-medium"
                                >
                                  Labour thekedar ledger
                                </label>
                                <Select
                                  items={thekedarOptions}
                                  disabled={thekedarsQuery.isPending}
                                  value={field.state.value ?? null}
                                  onValueChange={(value) =>
                                    field.handleChange(
                                      typeof value === 'string' && value.length > 0
                                        ? value
                                        : null,
                                    )
                                  }
                                >
                                  <SelectTrigger
                                    id="outgoing-labour-thekedar-ledger"
                                    className="w-full"
                                    aria-invalid={message ? true : undefined}
                                  >
                                    <SelectValue
                                      placeholder={
                                        thekedarsQuery.isPending
                                          ? 'Loading thekedars…'
                                          : 'Select thekedar ledger'
                                      }
                                    />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {thekedarOptions.map((option) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                {message ? <FieldError errors={[{ message }]} /> : null}
                                {thekedarsQuery.isSuccess && thekedarOptions.length === 0 ? (
                                  <p className="text-muted-foreground text-xs">
                                    No thekedar ledgers found. Create a ledger under Sundry
                                    Creditors first.
                                  </p>
                                ) : null}
                                <p className="text-muted-foreground text-xs">
                                  Selected charges credit this payable ledger
                                  {selectedIds.length > 0
                                    ? ` · preview ${formatInr(
                                        items
                                          .filter((item) => selectedIds.includes(item.id))
                                          .reduce((sum, item) => sum + (item.amount ?? 0), 0),
                                      )}`
                                    : ''}
                                  .
                                </p>
                              </div>
                            )
                          }}
                        </form.Field>
                      ) : null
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
