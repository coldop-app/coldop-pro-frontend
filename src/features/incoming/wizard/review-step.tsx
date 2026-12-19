import { IndianRupeeIcon, ReceiptIcon } from 'lucide-react'
import { IncomingReviewSummary } from '@/features/incoming/forms/incoming-summary-sheet'
import type { RateUnit } from '@/features/people/types'
import type { IncomingFormValues } from '@/features/incoming/types'
import {
  chargeAmount,
  chargeRateUnitLabel,
  lotTotalsFromQuantities,
} from '@/features/incoming/wizard/charge-amount'
import { incomingWizardFormOptions } from '@/features/incoming/wizard/options'
import { labourChargeThekedarName } from '@/features/incoming/wizard/charges-form'
import {
  resolveSelectableCharges,
  sumSelectableChargeRates,
  type SelectableCharge,
} from '@/features/incoming/wizard/sample-charges'
import type { StepId } from '@/features/incoming/wizard/schema'
import { submitWith } from '@/features/incoming/wizard/wizard-utils'
import { formatInr } from '@/features/finances/shared/format-currency'
import { useThekedarLedgers } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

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

type ReviewStepProps = {
  onEdit: (step: StepId) => void
  farmerLabel: string
  costPerBag?: number
  rateUnit?: RateUnit
  commodityLabel?: string
  varietyLabel?: string
  stockFilterLabel?: string
  sizeLabelById?: Map<string, string>
  chamberLabelById?: Map<string, string>
  showCommodity?: boolean
  enableWeightTracking?: boolean
  /** When false, labour/recovery cards are hidden (Finances feature off). */
  showCharges?: boolean
  gatePassSchema: { safeParse: (value: unknown) => { success: boolean; data?: IncomingFormValues } }
}

export const ReviewStep = withForm({
  ...incomingWizardFormOptions,
  props: {
    onEdit: (_step: StepId) => {},
    farmerLabel: '',
    costPerBag: undefined as number | undefined,
    rateUnit: undefined as RateUnit | undefined,
    commodityLabel: undefined as string | undefined,
    varietyLabel: undefined as string | undefined,
    stockFilterLabel: undefined as string | undefined,
    sizeLabelById: undefined as Map<string, string> | undefined,
    chamberLabelById: undefined as Map<string, string> | undefined,
    showCommodity: false,
    enableWeightTracking: false,
    showCharges: true,
    gatePassSchema: {
      safeParse: () => ({ success: false }),
    } as ReviewStepProps['gatePassSchema'],
  },
  render: function ReviewStepRender({
    form,
    onEdit,
    farmerLabel,
    costPerBag,
    rateUnit,
    commodityLabel,
    varietyLabel,
    stockFilterLabel,
    sizeLabelById,
    chamberLabelById,
    showCommodity = false,
    enableWeightTracking = false,
    showCharges = true,
    gatePassSchema,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(showCharges ? organizationId : null)
    const thekedarsQuery = useThekedarLedgers(showCharges ? organizationId : null)
    const chargeCatalog = chargesQuery.data ?? []
    const thekedarCatalog = thekedarsQuery.data ?? []

    return (
      <form
        id="incoming-review-step"
        noValidate
        className="space-y-7"
        onSubmit={submitWith(() => form.handleSubmit())}
      >
        <form.Subscribe selector={(state) => state.values}>
          {(values) => {
            const parsed = gatePassSchema.safeParse(values.gatePass)
            const summaryValues = parsed.success ? parsed.data : null
            const totals = lotTotalsFromQuantities(values.gatePass.quantities)

            const toSelectable = (
              charge: (typeof chargeCatalog)[number],
            ): SelectableCharge => ({
              id: charge.id,
              label: charge.activity,
              description: chargeCategoryLabels[charge.category],
              rate: charge.rate,
              unit: chargeRateUnitLabel(charge.rateUnit),
              category: charge.category,
              amount: chargeAmount(charge.rate, charge.rateUnit, totals).amount,
            })

            const labourPool = chargeCatalog
              .filter((charge) => charge.category === 'INCOMING' && charge.status === 'active')
              .map(toSelectable)
            const selectedCharges = showCharges
              ? resolveSelectableCharges(labourPool, values.charges.selectedIds).map((charge) => ({
                  ...charge,
                  thekedarName: labourChargeThekedarName(
                    values.charges.thekedarByChargeId,
                    charge.id,
                    thekedarCatalog,
                  ),
                }))
              : []
            const selectedBilling = showCharges
              ? resolveSelectableCharges(labourPool, values.farmerBilling.selectedIds)
              : []
            const recoveredIdSet = new Set(values.farmerBilling.selectedIds)
            const storeBorneCharges = selectedCharges
              .filter((charge) => !recoveredIdSet.has(charge.id))
              .map((charge) => ({ ...charge, thekedarName: null }))

            return (
              <ReviewBillingBlock
                summaryValues={summaryValues ?? null}
                selectedCharges={selectedCharges}
                selectedBilling={selectedBilling}
                storeBorneCharges={storeBorneCharges}
                farmerLabel={farmerLabel}
                costPerBag={costPerBag}
                rateUnit={rateUnit}
                commodityLabel={commodityLabel}
                varietyLabel={varietyLabel}
                stockFilterLabel={stockFilterLabel}
                sizeLabelById={sizeLabelById}
                chamberLabelById={chamberLabelById}
                showCommodity={showCommodity}
                enableWeightTracking={enableWeightTracking}
                showCharges={showCharges}
                onEdit={onEdit}
              />
            )
          }}
        </form.Subscribe>

        <div className="hidden" aria-hidden>
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(busy) => (
              <button type="submit" disabled={busy}>
                {busy ? 'Submitting…' : 'Confirm & submit'}
              </button>
            )}
          </form.Subscribe>
        </div>
      </form>
    )
  },
})

function ReviewBillingBlock({
  summaryValues,
  selectedCharges,
  selectedBilling,
  storeBorneCharges,
  farmerLabel,
  costPerBag,
  rateUnit,
  commodityLabel,
  varietyLabel,
  stockFilterLabel,
  sizeLabelById,
  chamberLabelById,
  showCommodity,
  enableWeightTracking,
  showCharges,
  onEdit,
}: {
  summaryValues: IncomingFormValues | null
  selectedCharges: SelectableCharge[]
  selectedBilling: SelectableCharge[]
  storeBorneCharges: SelectableCharge[]
  farmerLabel: string
  costPerBag?: number
  rateUnit?: RateUnit
  commodityLabel?: string
  varietyLabel?: string
  stockFilterLabel?: string
  sizeLabelById?: Map<string, string>
  chamberLabelById?: Map<string, string>
  showCommodity?: boolean
  enableWeightTracking?: boolean
  showCharges?: boolean
  onEdit: (step: StepId) => void
}) {
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {showCharges
            ? 'Verify gate pass details, labour charges paid to thekedar, and which of those are recovered from the farmer. Default on-inward rent is always applied automatically.'
            : 'Verify gate pass details before submitting.'}
        </p>
        <button
          type="button"
          onClick={() => onEdit('gatePass')}
          className="text-primary shrink-0 text-xs font-medium hover:underline"
        >
          Edit details
        </button>
      </div>

      {summaryValues ? (
        <IncomingReviewSummary
          values={summaryValues}
          farmerLabel={farmerLabel}
          costPerBag={costPerBag}
          rateUnit={rateUnit}
          commodityLabel={commodityLabel}
          varietyLabel={varietyLabel}
          stockFilterLabel={stockFilterLabel}
          sizeLabelById={sizeLabelById}
          chamberLabelById={chamberLabelById}
          showCommodity={showCommodity}
          enableWeightTracking={enableWeightTracking}
        />
      ) : (
        <div className="border-border/50 bg-muted/20 rounded-xl border border-dashed px-4 py-8 text-center">
          <p className="text-sm font-medium">Gate pass details are incomplete</p>
          <button
            type="button"
            className="text-primary mt-2 text-sm font-medium hover:underline"
            onClick={() => onEdit('gatePass')}
          >
            Go back to gate pass details
          </button>
        </div>
      )}

      {showCharges ? (
        <>
          <SelectedChargesCard
            title="Labour charges"
            icon={ReceiptIcon}
            items={selectedCharges}
            onEdit={() => onEdit('charges')}
          />

          <SelectedChargesCard
            title="Recovered from farmer"
            icon={IndianRupeeIcon}
            items={selectedBilling}
            onEdit={() => onEdit('farmerBilling')}
          />

          {storeBorneCharges.length > 0 ? (
            <SelectedChargesCard
              title="Store-borne labour"
              icon={ReceiptIcon}
              items={storeBorneCharges}
              onEdit={() => onEdit('farmerBilling')}
            />
          ) : null}
        </>
      ) : null}
    </div>
  )
}
