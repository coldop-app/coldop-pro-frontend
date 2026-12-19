import { IndianRupeeIcon, ReceiptIcon } from 'lucide-react'
import {
  chargeAmount,
  chargeRateUnitLabel,
  type LotTotals,
} from '@/features/incoming/wizard/charge-amount'
import { labourChargeThekedarName } from '@/features/incoming/wizard/charges-form'
import {
  resolveSelectableCharges,
  sumSelectableChargeRates,
  type SelectableCharge,
} from '@/features/incoming/wizard/sample-charges'
import { submitWith } from '@/features/incoming/wizard/wizard-utils'
import { formatInr } from '@/features/finances/shared/format-currency'
import { useThekedarLedgers } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { ShedGradingReviewContent } from '@/features/shed/forms/shed-grading-summary-sheet'
import { gradingWizardFormOptions } from '@/features/shed/grading-wizard/options'
import type { StepId } from '@/features/shed/grading-wizard/schema'
import type { ShedGradingQuantityRow } from '@/features/shed/schemas/shed-grading-form-types'
import {
  gradingTotalWeightKg,
  sumGradingBags,
} from '@/features/shed/schemas/shed-grading-form-types'
import type { GradingSourcePass } from '@/features/shed/utils/grading-source-pass'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function totalsFromGradingQuantities(rows: ShedGradingQuantityRow[]): LotTotals {
  return {
    bags: sumGradingBags(rows),
    weight: gradingTotalWeightKg(rows),
  }
}

function SelectedChargesCard({
  title,
  icon: Icon,
  items,
  subtitle,
  onEdit,
}: {
  title: string
  icon: typeof ReceiptIcon
  items: SelectableCharge[]
  subtitle?: string | null
  onEdit: () => void
}) {
  const total = sumSelectableChargeRates(items)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-md">
              <Icon className="size-3.5" />
            </span>
            <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
              {title}
            </span>
          </div>
          {subtitle ? <p className="text-muted-foreground pl-8 text-xs">{subtitle}</p> : null}
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="text-primary text-xs font-medium hover:underline"
        >
          Edit
        </button>
      </div>
      <div className="divide-border/40 border-border/50 bg-card divide-y rounded-xl border px-4">
        {items.length === 0 ? (
          <p className="text-muted-foreground py-3 text-sm">None selected</p>
        ) : (
          <>
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-4 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium">{item.label}</p>
                  <p className="text-muted-foreground text-xs">
                    {formatInr(item.rate)} {item.unit}
                  </p>
                  {item.thekedarName ? (
                    <p className="text-muted-foreground text-xs">Thekedar: {item.thekedarName}</p>
                  ) : null}
                </div>
                <p className="shrink-0 font-medium tabular-nums">
                  {formatInr(item.amount ?? item.rate)}
                </p>
              </div>
            ))}
            <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <span className="text-muted-foreground">Amount total</span>
              <span className="font-semibold tabular-nums">{formatInr(total)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export const GradingShedReviewStep = withForm({
  ...gradingWizardFormOptions,
  props: {
    onEdit: (_step: StepId) => {},
    farmerLabel: '',
    varietyLabel: '',
    commodityLabel: '',
    selectedGatePasses: [] as GradingSourcePass[],
    bagSizeLabelById: new Map<string, string>(),
    gatePassNoLabel: 'New',
  },
  render: function GradingShedReviewStepRender({
    form,
    onEdit,
    farmerLabel,
    varietyLabel,
    commodityLabel,
    selectedGatePasses,
    bagSizeLabelById,
    gatePassNoLabel,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(organizationId)
    const thekedarsQuery = useThekedarLedgers(organizationId)

    return (
      <form
        id="grading-shed-review-step"
        noValidate
        className="space-y-7"
        onSubmit={submitWith(() => form.handleSubmit())}
      >
        <form.Subscribe selector={(state) => state.values}>
          {(values) => {
            const totals = totalsFromGradingQuantities(values.gradingDetails.quantities)
            const shedCharges = (chargesQuery.data ?? []).filter(
              (charge) => charge.category === 'SHED' && charge.status === 'active',
            )
            const catalogue: SelectableCharge[] = shedCharges.map((charge) => {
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
            const labourItems = resolveSelectableCharges(catalogue, values.charges.selectedIds).map(
              (charge) => ({
                ...charge,
                thekedarName: labourChargeThekedarName(
                  values.charges.thekedarByChargeId,
                  charge.id,
                  thekedarsQuery.data ?? [],
                ),
              }),
            )
            const recoveredItems = resolveSelectableCharges(
              catalogue,
              values.farmerBilling.selectedIds,
            )
            const recoveredIds = new Set(values.farmerBilling.selectedIds)
            const storeBorneItems = labourItems
              .filter((item) => !recoveredIds.has(item.id))
              .map((item) => ({ ...item, thekedarName: null }))

            return (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
                      Grading pass
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit('selectSources')}
                      className="text-primary text-xs font-medium hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <ShedGradingReviewContent
                    values={values.gradingDetails}
                    farmerLabel={farmerLabel}
                    varietyLabel={varietyLabel}
                    commodityLabel={commodityLabel}
                    selectedGatePasses={selectedGatePasses}
                    bagSizeLabelById={bagSizeLabelById}
                    gatePassNoLabel={gatePassNoLabel}
                  />
                </div>

                <SelectedChargesCard
                  title="Labour charges"
                  icon={ReceiptIcon}
                  items={labourItems}
                  onEdit={() => onEdit('charges')}
                />
                <SelectedChargesCard
                  title="Recovered from farmer"
                  icon={IndianRupeeIcon}
                  items={recoveredItems}
                  onEdit={() => onEdit('farmerBilling')}
                />
                <SelectedChargesCard
                  title="Store-borne labour"
                  icon={ReceiptIcon}
                  items={storeBorneItems}
                  onEdit={() => onEdit('farmerBilling')}
                />
              </>
            )
          }}
        </form.Subscribe>
      </form>
    )
  },
})