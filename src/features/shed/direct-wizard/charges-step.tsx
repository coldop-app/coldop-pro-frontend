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
  type LotTotals,
} from '@/features/incoming/wizard/charge-amount'
import { ChargeSelectList } from '@/features/incoming/wizard/charge-select-list'
import type { SelectableCharge } from '@/features/incoming/wizard/sample-charges'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { zodGroupValidator } from '@/features/incoming/wizard/zod-validator'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import type { DirectShedQuantityRow } from '@/features/shed/schemas/direct-shed-form-schema'
import {
  sumDirectShedNetWeight,
  sumDirectShedQuantityBags,
} from '@/features/shed/schemas/direct-shed-form-schema'
import { chargesStepSchema } from '@/features/shed/direct-wizard/schema'
import { directShedWizardFormOptions } from '@/features/shed/direct-wizard/options'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function totalsFromQuantities(quantities: DirectShedQuantityRow[]): LotTotals {
  return {
    bags: sumDirectShedQuantityBags(quantities),
    weight: sumDirectShedNetWeight(quantities),
  }
}

export const DirectShedChargesStep = withForm({
  ...directShedWizardFormOptions,
  props: {
    onNext: () => {},
  },
  render: function DirectShedChargesStepRender({ form, onNext }) {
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
    const shedCharges = useMemo(
      () =>
        (chargesQuery.data ?? []).filter(
          (charge) => charge.category === 'SHED' && charge.status === 'active',
        ),
      [chargesQuery.data],
    )
    const chargesLoaded = chargesQuery.isSuccess
    const shedIds = useMemo(
      () => new Set(shedCharges.map((charge) => charge.id)),
      [shedCharges],
    )

    useEffect(() => {
      if (!chargesLoaded) return
      const selected = form.getFieldValue('charges.selectedIds')
      const next = selected.filter((id) => shedIds.has(id))
      if (next.length !== selected.length) {
        form.setFieldValue('charges.selectedIds', next)
      }
    }, [form, shedIds, chargesLoaded])

    /** Opt-in recovery: do not auto-add newly selected charges to farmer billing. */
    const handleSelectionChange = (nextIds: string[]) => {
      const nextSet = new Set(nextIds)
      const recovery = form
        .getFieldValue('farmerBilling.selectedIds')
        .filter((id) => nextSet.has(id))
      form.setFieldValue('charges.selectedIds', nextIds)
      form.setFieldValue('farmerBilling.selectedIds', recovery)
    }

    return (
      <form.Subscribe selector={(state) => state.values.directShedDetails.quantities}>
        {(quantities) => {
          const totals = totalsFromQuantities(quantities)
          const items: SelectableCharge[] = shedCharges.map((charge) => {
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
                  id="direct-shed-charges-step"
                  noValidate
                  className="space-y-5"
                  onSubmit={submitWith(() => group.handleSubmit())}
                >
                  <FieldSet>
                    <FieldLegend className="font-heading text-base font-semibold">
                      Select labour charges
                    </FieldLegend>
                    <FieldDescription>
                      Apply shed labour charges paid to a thekedar. You can continue without
                      selecting any. On the next step you choose which of these to recover from the
                      farmer.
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
                      ) : shedCharges.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No active shed charges are configured for this cold storage. You can add
                          them in Settings → Preferences, or continue without charges.
                        </p>
                      ) : (
                        <ChargeSelectList
                          items={items}
                          selectedIds={field.state.value.filter((id) => shedIds.has(id))}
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
                                  htmlFor="direct-shed-labour-thekedar"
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
                                    id="direct-shed-labour-thekedar"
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

                  {totals.bags > 0 ? (
                    <p className="text-muted-foreground text-xs">
                      Amounts use {totals.bags.toLocaleString('en-IN')} bags
                      {totals.weight > 0
                        ? ` · ${totals.weight.toLocaleString('en-IN', {
                            maximumFractionDigits: 3,
                          })} kg`
                        : ''}{' '}
                      from your quantities.
                    </p>
                  ) : null}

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
