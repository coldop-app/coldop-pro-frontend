import type { ReactNode } from 'react'
import {
  Calendar,
  FileText,
  Package2,
  Scale,
  User2,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import type { DirectShedFormValues } from '@/features/shed/schemas/direct-shed-form-schema'
import {
  averageWeightPerBag,
  sumDirectShedNetWeight,
  sumDirectShedQuantityBags,
} from '@/features/shed/schemas/direct-shed-form-schema'
import { cn } from '@/lib/utils'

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

function SummaryCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'divide-border/40 border-border/50 bg-card divide-y rounded-xl border px-4',
        className,
      )}
    >
      {children}
    </div>
  )
}

type DirectShedReviewSummaryProps = {
  values: DirectShedFormValues
  farmerLabel: string
  commodityLabel?: string
  varietyLabel?: string
  shedLabel?: string
  bagSizeLabelById: Map<string, string>
  showCommodity?: boolean
  enableWeightTracking?: boolean
}

/** Inline review summary for the direct shed wizard review step. */
export function DirectShedReviewSummary({
  values,
  farmerLabel,
  commodityLabel,
  varietyLabel,
  shedLabel,
  bagSizeLabelById,
  showCommodity = false,
  enableWeightTracking = false,
}: DirectShedReviewSummaryProps) {
  const activeRows = values.quantities.filter(
    (row) => (row.qty ?? 0) > 0 && row.size.trim() !== '',
  )
  const totalBags = sumDirectShedQuantityBags(activeRows)
  const netWeight = sumDirectShedNetWeight(activeRows)
  const avgPerBag = averageWeightPerBag(netWeight, totalBags)

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <SectionLabel icon={User2}>Account</SectionLabel>
        <SummaryCard>
          <DetailRow label="Farmer" value={farmerLabel || '—'} icon={User2} />
        </SummaryCard>
      </div>

      <div className="space-y-2">
        <SectionLabel icon={Warehouse}>Shed details</SectionLabel>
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
                value={
                  enableWeightTracking && row.weight != null
                    ? `${(row.qty ?? 0).toLocaleString('en-IN')} · ${row.weight.toLocaleString('en-IN')} kg/bag`
                    : (row.qty ?? 0).toLocaleString('en-IN')
                }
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
          {enableWeightTracking ? (
            <>
              <DetailRow
                label="Net weight"
                value={
                  netWeight > 0 ? `${netWeight.toLocaleString('en-IN')} kg` : '—'
                }
                icon={Scale}
                valueClassName="font-semibold tabular-nums"
              />
              <DetailRow
                label="Avg weight/bag"
                value={
                  avgPerBag != null ? `${avgPerBag.toLocaleString('en-IN')} kg` : '—'
                }
                valueClassName="tabular-nums"
              />
            </>
          ) : null}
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
