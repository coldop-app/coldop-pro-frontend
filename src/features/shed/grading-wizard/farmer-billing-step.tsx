import { useEffect, useMemo } from 'react'
import { FieldDescription, FieldLegend, FieldSet } from '@/components/ui/field'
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
import { gradingWizardFormOptions } from '@/features/shed/grading-wizard/options'
import type { ShedGradingQuantityRow } from '@/features/shed/schemas/shed-grading-form-types'
import { farmerBillingStepSchema } from '@/features/shed/wizard/schema'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function totalsFromGradingQuantities(rows: ShedGradingQuantityRow[]): LotTotals {
  let bags = 0
  let weight = 0
  for (const row of rows) {
    const qty = row.qty ?? 0
    if (qty <= 0) continue
    bags += qty
    if (row.weight != null) weight += qty * row.weight
  }
  return { bags, weight }
}

/**
 * Recover a subset of shed labour charges from the farmer.
 * Defaults to all labour charges selected (matches direct shed); user can deselect.
 */
export const GradingShedFarmerBillingStep = withForm({
  ...gradingWizardFormOptions,
  props: {
    onNext: () => {},
  },
  render: function GradingShedFarmerBillingStepRender({ form, onNext }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(organizationId)
    const chargesLoaded = chargesQuery.isSuccess
    const shedById = useMemo(() => {
      const map = new Map(
        (chargesQuery.data ?? [])
          .filter((charge) => charge.category === 'SHED' && charge.status === 'active')
          .map((charge) => [charge.id, charge] as const),
      )
      return map
    }, [chargesQuery.data])

    useEffect(() => {
      if (!chargesLoaded) return
      const labourIds = form.getFieldValue('charges.selectedIds')
      const labourSet = new Set(labourIds.filter((id) => shedById.has(id)))
      const selected = form.getFieldValue('farmerBilling.selectedIds')
      const pruned = selected.filter((id) => labourSet.has(id))
      if (pruned.length === 0 && labourSet.size > 0) {
        form.setFieldValue('farmerBilling.selectedIds', [...labourSet])
        return
      }
      if (pruned.length !== selected.length) {
        form.setFieldValue('farmerBilling.selectedIds', pruned)
      }
    }, [form, shedById, chargesLoaded])

    return (
      <form.Subscribe
        selector={(state) => ({
          labourIds: state.values.charges.selectedIds,
          quantities: state.values.gradingDetails.quantities,
        })}
      >
        {({ labourIds, quantities }) => {
          const recoverableIds = labourIds.filter((id) => shedById.has(id))
          const recoverableIdSet = new Set(recoverableIds)
          const totals = totalsFromGradingQuantities(quantities)
          const items: SelectableCharge[] = recoverableIds.flatMap((id) => {
            const charge = shedById.get(id)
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
                  id="grading-shed-farmer-billing-step"
                  noValidate
                  className="space-y-5"
                  onSubmit={submitWith(() => group.handleSubmit())}
                >
                  <FieldSet>
                    <FieldLegend className="font-heading text-base font-semibold">
                      Recover from farmer
                    </FieldLegend>
                    <FieldDescription>
                      Choose which grading labour charges the store should recover from this
                      farmer. Charges you deselect stay store-borne.
                    </FieldDescription>
                  </FieldSet>

                  <form.Field name="farmerBilling.selectedIds">
                    {(field) =>
                      recoverableIds.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No labour charges were selected on the previous step. You can continue.
                        </p>
                      ) : (
                        <ChargeSelectList
                          items={items}
                          selectedIds={field.state.value.filter((id) => recoverableIdSet.has(id))}
                          onChange={field.handleChange}
                          emptyHint="None recovered — all selected labour stays store-borne."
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
