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
import type { DirectShedQuantityRow } from '@/features/shed/schemas/direct-shed-form-schema'
import {
  sumDirectShedNetWeight,
  sumDirectShedQuantityBags,
} from '@/features/shed/schemas/direct-shed-form-schema'
import { farmerBillingStepSchema } from '@/features/shed/direct-wizard/schema'
import { directShedWizardFormOptions } from '@/features/shed/direct-wizard/options'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function totalsFromQuantities(quantities: DirectShedQuantityRow[]): LotTotals {
  return {
    bags: sumDirectShedQuantityBags(quantities),
    weight: sumDirectShedNetWeight(quantities),
  }
}

/**
 * Recover a subset of shed labour charges from the farmer.
 * Defaults to all labour charges selected (matches vibe); user can deselect.
 */
export const DirectShedFarmerBillingStep = withForm({
  ...directShedWizardFormOptions,
  props: {
    onNext: () => {},
  },
  render: function DirectShedFarmerBillingStepRender({ form, onNext }) {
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
          quantities: state.values.directShedDetails.quantities,
        })}
      >
        {({ labourIds, quantities }) => {
          const recoverableIds = labourIds.filter((id) => shedById.has(id))
          const recoverableIdSet = new Set(recoverableIds)
          const totals = totalsFromQuantities(quantities)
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
                  id="direct-shed-farmer-billing-step"
                  noValidate
                  className="space-y-5"
                  onSubmit={submitWith(() => group.handleSubmit())}
                >
                  <FieldSet>
                    <FieldLegend className="font-heading text-base font-semibold">
                      Recover from farmer
                    </FieldLegend>
                    <FieldDescription>
                      Choose which shed labour charges the store should recover from this farmer.
                      Charges you deselect stay store-borne.
                    </FieldDescription>
                  </FieldSet>

                  <form.Field name="farmerBilling.selectedIds">
                    {(field) =>
                      recoverableIds.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          No labour charges were selected in the previous step. You can continue.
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
