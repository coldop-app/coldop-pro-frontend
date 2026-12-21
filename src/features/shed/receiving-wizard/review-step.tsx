import type { ReactNode } from 'react'
import {
  Calendar,
  FileText,
  Package2,
  ReceiptIcon,
  Scale,
  User2,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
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
import { useCharges } from '@/features/settings/hooks/use-charges'
import { chargeCategoryLabels } from '@/features/settings/types'
import type { DirectShedQuantityRow } from '@/features/shed/schemas/direct-shed-form-schema'
import { sumDirectShedQuantityBags } from '@/features/shed/schemas/direct-shed-form-schema'
import {
  createReceivingFormSchema,
  type ReceivingFormSchemaConfig,
  type ReceivingFormValues,
} from '@/features/shed/schemas/receiving-form-schema'
import type { StepId } from '@/features/shed/receiving-wizard/schema'
import { receivingWizardFormOptions } from '@/features/shed/receiving-wizard/options'
import { withForm } from '@/lib/form/form'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

function totalsFromQuantities(quantities: DirectShedQuantityRow[]): LotTotals {
  return {
    bags: sumDirectShedQuantityBags(quantities),
    weight: 0,
  }
}

function formatReviewDate(iso: string) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function DetailRow({
  label,
  value,
  icon: Icon,
  valueClassName,
}: {
  label: string
  value: ReactNode
  icon?: LucideIcon
  valueClassName?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-xs">
        {Icon ? <Icon className="size-3.5 shrink-0" /> : null}
        {label}
      </span>
      <span className={cn('text-foreground text-right text-sm font-medium', valueClassName)}>
        {value ?? '—'}
      </span>
    </div>
  )
}

function SectionLabel({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-md">
        <Icon className="size-3.5" />
      </span>
      <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
        {children}
      </span>
    </div>
  )
}

function SummaryCard({ children }: { children: ReactNode }) {
  return (
    <div className="divide-border/40 border-border/50 bg-card divide-y rounded-xl border px-4">
      {children}
    </div>
  )
}

function ReceivingReviewSummary({
  values,
  partyLabel,
  commodityLabel,
  varietyLabel,
  shedLabel,
  bagSizeLabelById,
  showCommodity,
}: {
  values: ReceivingFormValues
  partyLabel: string
  commodityLabel?: string
  varietyLabel?: string
  shedLabel?: string
  bagSizeLabelById: Map<string, string>
  showCommodity: boolean
}) {
  const activeRows = values.quantities.filter(
    (row) => (row.qty ?? 0) > 0 && row.size.trim() !== '',
  )
  const totalBags = sumDirectShedQuantityBags(activeRows)

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <SectionLabel icon={User2}>Party</SectionLabel>
        <SummaryCard>
          <DetailRow label="Trading ledger" value={partyLabel || '—'} icon={User2} />
        </SummaryCard>
      </div>

      <div className="space-y-2">
        <SectionLabel icon={Warehouse}>Receiving details</SectionLabel>
        <SummaryCard>
          {showCommodity && (commodityLabel || values.commodityId) ? (
            <DetailRow label="Commodity" value={commodityLabel || values.commodityId} />
          ) : null}
          <DetailRow
            label="Variety"
            value={varietyLabel || values.varietyId || '—'}
            icon={Package2}
          />
          <DetailRow
            label="Shed"
            value={shedLabel || values.shedOptionId || '—'}
            icon={Warehouse}
          />
          <DetailRow label="Date" value={formatReviewDate(values.date)} icon={Calendar} />
          {values.manualParchiNumber.trim() ? (
            <DetailRow
              label="Manual parchi no."
              value={values.manualParchiNumber.trim()}
              valueClassName="font-mono tabular-nums"
            />
          ) : null}
        </SummaryCard>
      </div>

      <div className="space-y-2">
        <SectionLabel icon={Scale}>Quantities</SectionLabel>
        <SummaryCard>
          {activeRows.length === 0 ? (
            <DetailRow label="Bags" value="—" />
          ) : (
            activeRows.map((row) => (
              <DetailRow
                key={row.id}
                label={bagSizeLabelById.get(row.size) || row.size}
                value={(row.qty ?? 0).toLocaleString('en-IN')}
                valueClassName="tabular-nums"
              />
            ))
          )}
          <DetailRow
            label="Total bags"
            value={totalBags.toLocaleString('en-IN')}
            icon={Package2}
            valueClassName="font-semibold tabular-nums"
          />
        </SummaryCard>
      </div>

      {values.remarks.trim() ? (
        <div className="space-y-2">
          <SectionLabel icon={FileText}>Remarks</SectionLabel>
          <div className="border-border/50 bg-muted/15 rounded-xl border border-dashed px-4 py-3">
            <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap italic">
              {values.remarks}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function SelectedChargesCard({
  items,
  onEdit,
}: {
  items: SelectableCharge[]
  onEdit: () => void
}) {
  const total = sumSelectableChargeRates(items)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-md">
            <ReceiptIcon className="size-3.5" />
          </span>
          <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
            Shed charges
          </span>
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

export const ReceivingReviewStep = withForm({
  ...receivingWizardFormOptions,
  props: {
    onEdit: (_step: StepId) => {},
    partyLabel: '',
    commodityLabel: undefined as string | undefined,
    varietyLabel: undefined as string | undefined,
    shedLabel: undefined as string | undefined,
    bagSizeLabelById: new Map<string, string>(),
    showCommodity: false,
    schemaConfig: { bagSizes: [], requireWeight: false } as ReceivingFormSchemaConfig,
  },
  render: function ReceivingReviewStepRender({
    form,
    onEdit,
    partyLabel,
    commodityLabel,
    varietyLabel,
    shedLabel,
    bagSizeLabelById,
    showCommodity = false,
    schemaConfig,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const chargesQuery = useCharges(organizationId)
    const thekedarsQuery = useThekedarLedgers(organizationId)
    const detailsSchema = createReceivingFormSchema(schemaConfig)

    return (
      <form
        id="receiving-review-step"
        noValidate
        className="space-y-7"
        onSubmit={submitWith(() => form.handleSubmit())}
      >
        <form.Subscribe selector={(state) => state.values}>
          {(values) => {
            const parsed = detailsSchema.safeParse(values.receivingDetails)
            const summaryValues: ReceivingFormValues | null = parsed.success
              ? parsed.data
              : null
            const totals = totalsFromQuantities(values.receivingDetails.quantities)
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

            return (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-foreground/70 text-[11px] font-bold tracking-widest uppercase">
                      Receiving pass
                    </span>
                    <button
                      type="button"
                      onClick={() => onEdit('receivingDetails')}
                      className="text-primary text-xs font-medium hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  {summaryValues ? (
                    <ReceivingReviewSummary
                      values={summaryValues}
                      partyLabel={partyLabel}
                      commodityLabel={commodityLabel}
                      varietyLabel={varietyLabel}
                      shedLabel={shedLabel}
                      bagSizeLabelById={bagSizeLabelById}
                      showCommodity={showCommodity}
                    />
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      Complete receiving details before reviewing.
                    </p>
                  )}
                </div>

                <SelectedChargesCard items={labourItems} onEdit={() => onEdit('charges')} />
              </>
            )
          }}
        </form.Subscribe>
      </form>
    )
  },
})
