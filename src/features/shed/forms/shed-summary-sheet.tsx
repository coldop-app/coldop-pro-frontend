import type { ReactNode } from 'react'
import { useMemo } from 'react'
import {
  Calendar,
  FileText,
  Scale,
  User2,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import type { ShedFormValues } from '@/features/shed/types'
import {
  lotAllocationsToMatrixKeys,
} from '@/features/shed/utils/map-incoming-to-shed-passes'
import { AllocationReviewByVariety } from '@/features/transfer-stock/forms/allocation-review-by-variety'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { buildTransferItems } from '@/features/transfer-stock/utils/gate-pass-matrix-utils'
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

export function ShedReviewSummary({
  values,
  farmerLabel,
  commodityLabel,
  stockFilterLabel,
  shedLabel,
  storagePasses,
  showCommodity = false,
}: {
  values: ShedFormValues
  farmerLabel: string
  commodityLabel?: string
  stockFilterLabel?: string
  shedLabel?: string
  storagePasses: StorageGatePass[]
  showCommodity?: boolean
}) {
  const matrixAllocations = useMemo(
    () => lotAllocationsToMatrixKeys(values.allocations, storagePasses),
    [values.allocations, storagePasses],
  )
  const shedItems = useMemo(
    () => buildTransferItems(matrixAllocations, storagePasses),
    [matrixAllocations, storagePasses],
  )
  const totalBags = shedItems.reduce((sum, item) => sum + item.quantity, 0)
  const varietyCount = useMemo(() => {
    const names = new Set<string>()
    for (const item of shedItems) {
      const pass = storagePasses.find((p) => p._id === item.storageGatePassId)
      names.add(pass?.variety?.trim() || '—')
    }
    return names.size
  }, [shedItems, storagePasses])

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
          <DetailRow label="Shed" value={shedLabel || values.shedOptionId || '—'} icon={Warehouse} />
          <DetailRow label="Date" value={formatReviewDate(values.date)} icon={Calendar} />
          {stockFilterLabel || values.stockFilterOptionId ? (
            <DetailRow
              label="Stock filter"
              value={stockFilterLabel || values.stockFilterOptionId}
            />
          ) : null}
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
        <SectionLabel icon={Scale}>Allocations</SectionLabel>
        {shedItems.length > 0 ? (
          <p className="text-muted-foreground text-xs">
            {varietyCount > 1
              ? `${varietyCount.toLocaleString('en-IN')} varieties on this shed pass`
              : 'Stock lines for this shed pass'}
          </p>
        ) : null}
        <AllocationReviewByVariety items={shedItems} passes={storagePasses} variant="card" />
        <SummaryCard className="mt-3">
          <DetailRow
            label="Total bags"
            value={totalBags.toLocaleString('en-IN')}
            icon={Warehouse}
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
