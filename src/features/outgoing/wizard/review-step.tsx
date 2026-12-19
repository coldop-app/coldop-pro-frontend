import { IndianRupeeIcon, ReceiptIcon } from 'lucide-react'
import { formatInr } from '@/features/finances/shared/format-currency'
import { useThekedarLedgers } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { chargeAmount, chargeRateUnitLabel } from '@/features/incoming/wizard/charge-amount'
import { labourChargeThekedarName } from '@/features/incoming/wizard/charges-form'
import {
  resolveSelectableCharges,
  sumSelectableChargeRates,
  type SelectableCharge,
} from '@/features/incoming/wizard/sample-charges'
import { submitWith } from '@/features/incoming/wizard/wizard-utils'
import { OutgoingReviewSummary } from '@/features/outgoing/forms/outgoing-summary'
import type { OutgoingFormValues, OutgoingUiIncomingPass } from '@/features/outgoing/types'
import { totalsFromAllocations } from '@/features/outgoing/utils/allocation-totals'
import { outgoingWizardFormOptions } from '@/features/outgoing/wizard/options'
import type { StepId } from '@/features/outgoing/wizard/schema'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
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
  commodityLabel?: string
  stockFilterLabel?: string
  storagePasses: StorageGatePass[]
  visiblePasses: OutgoingUiIncomingPass[]
  showCommodity?: boolean
  /** When false, labour/recovery cards are hidden (Finances feature off). */
  showCharges?: boolean
  outgoingDetailsSchema: {
    safeParse: (value: unknown) => { success: boolean; data?: OutgoingFormValues }
  }
}

export const OutgoingReviewStep = withForm({
  ...outgoingWizardFormOptions,
  props: {
    onEdit: (_step: StepId) => {},
    farmerLabel: '',
    commodityLabel: undefined as string | undefined,
    stockFilterLabel: undefined as string | undefined,
    storagePasses: [] as StorageGatePass[],
    visiblePasses: [] as OutgoingUiIncomingPass[],
    showCommodity: false,
    showCharges: true,
    outgoingDetailsSchema: {
      safeParse: () => ({ success: false }),
    } as ReviewStepProps['outgoingDetailsSchema'],
  },
  render: function OutgoingReviewStepRender({
    form,
    onEdit,
    farmerLabel,
    commodityLabel,
    stockFilterLabel,
    storagePasses,
    visiblePasses,
    showCommodity = false,
    showCharges = true,
    outgoingDetailsSchema,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(showCharges ? organizationId : null)
    const thekedarsQuery = useThekedarLedgers(showCharges ? organizationId : null)
    const chargeCatalog = chargesQuery.data ?? []
    const thekedarCatalog = thekedarsQuery.data ?? []

    return (
      <form
        id="outgoing-review-step"
        noValidate
        className="space-y-7"
        onSubmit={submitWith(() => form.handleSubmit())}
      >
        <form.Subscribe selector={(state) => state.values}>
          {(values) => {
            const parsed = outgoingDetailsSchema.safeParse(values.outgoingDetails)
            const summaryValues = parsed.success ? parsed.data : null
            const totals = totalsFromAllocations(values.outgoingDetails.allocations, visiblePasses)

            const labourPool: SelectableCharge[] = chargeCatalog
              .filter((charge) => charge.category === 'OUTGOING' && charge.status === 'active')
              .map((charge) => ({
                id: charge.id,
                label: charge.activity,
                description: chargeCategoryLabels[charge.category],
                rate: charge.rate,
                unit: chargeRateUnitLabel(charge.rateUnit),
                category: charge.category,
                amount: chargeAmount(charge.rate, charge.rateUnit, totals).amount,
              }))
            const labourItems = showCharges
              ? resolveSelectableCharges(labourPool, values.charges.selectedIds).map((charge) => ({
                  ...charge,
                  thekedarName: labourChargeThekedarName(
                    values.charges.thekedarByChargeId,
                    charge.id,
                    thekedarCatalog,
                  ),
                }))
              : []
            const recoveredItems = showCharges
              ? resolveSelectableCharges(labourPool, values.farmerBilling.selectedIds)
              : []
            const recoveredIds = new Set(values.farmerBilling.selectedIds)
            const storeBorneItems = labourItems
              .filter((item) => !recoveredIds.has(item.id))
              .map((item) => ({ ...item, thekedarName: null }))

            return (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
                      Outgoing pass
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit('outgoingDetails')}
                      className="text-primary text-xs font-medium hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  {summaryValues ? (
                    <OutgoingReviewSummary
                      values={summaryValues}
                      farmerLabel={farmerLabel}
                      commodityLabel={commodityLabel}
                      stockFilterLabel={stockFilterLabel}
                      storagePasses={storagePasses}
                      showCommodity={showCommodity}
                    />
                  ) : (
                    <div className="border-border/50 bg-muted/20 rounded-xl border border-dashed px-4 py-8 text-center">
                      <p className="text-sm font-medium">Gate pass details are incomplete</p>
                      <button
                        type="button"
                        className="text-primary mt-2 text-sm font-medium hover:underline"
                        onClick={() => onEdit('outgoingDetails')}
                      >
                        Go back to gate pass details
                      </button>
                    </div>
                  )}
                </div>

                {showCharges ? (
                  <>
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
                    {storeBorneItems.length > 0 ? (
                      <SelectedChargesCard
                        title="Store-borne labour"
                        icon={ReceiptIcon}
                        items={storeBorneItems}
                        onEdit={() => onEdit('farmerBilling')}
                      />
                    ) : null}
                  </>
                ) : null}
              </>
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
