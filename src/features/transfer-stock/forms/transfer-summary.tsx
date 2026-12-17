import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { ArrowLeftRight, Calendar, FileText, Scale, User2, type LucideIcon } from 'lucide-react'
import { AllocationReviewByVariety } from '@/features/transfer-stock/forms/allocation-review-by-variety'
import type { TransferFormValues } from '@/features/transfer-stock/types'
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

export function TransferReviewSummary({
  values,
  fromFarmerLabel,
  toFarmerLabel,
  commodityLabel,
  stockFilterLabel,
  storagePasses,
  showCommodity = false,
}: {
  values: TransferFormValues
  fromFarmerLabel: string
  toFarmerLabel: string
  commodityLabel?: string
  stockFilterLabel?: string
  storagePasses: StorageGatePass[]
  showCommodity?: boolean
}) {
  const transferItems = useMemo(
    () => buildTransferItems(values.allocations, storagePasses),
    [values.allocations, storagePasses],
  )
  const totalBags = transferItems.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <SectionLabel icon={ArrowLeftRight}>Transfer</SectionLabel>
        <SummaryCard>
          <DetailRow label="From farmer" value={fromFarmerLabel} icon={User2} />
          <DetailRow label="To farmer" value={toFarmerLabel} icon={User2} />
          {showCommodity ? <DetailRow label="Commodity" value={commodityLabel ?? '—'} /> : null}
          {stockFilterLabel ? <DetailRow label="Stock filter" value={stockFilterLabel} /> : null}
          <DetailRow label="Date" value={formatReviewDate(values.date)} icon={Calendar} />
          <DetailRow
            label="Total bags"
            value={totalBags.toLocaleString('en-IN')}
            icon={Scale}
          />
          {values.remarks.trim() ? (
            <DetailRow label="Remarks" value={values.remarks.trim()} icon={FileText} />
          ) : null}
        </SummaryCard>
      </div>

      <div className="space-y-2">
        <SectionLabel icon={Scale}>Lots</SectionLabel>
        <AllocationReviewByVariety items={transferItems} passes={storagePasses} />
      </div>
    </div>
  )
}
