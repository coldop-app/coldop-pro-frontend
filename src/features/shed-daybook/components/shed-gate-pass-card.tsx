import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Ban,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Pencil,
  Scale,
  Sprout,
  TriangleAlert,
  User,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import type {
  ShedGatePassCardLot,
  ShedGatePassCardView,
  ShedGradingCardInputLine,
  ShedGradingCardOutputLine,
} from '@/features/shed-daybook/types'
import { cn } from '@/lib/utils'

function displayValue(value: string | number | null | undefined): string {
  if (value == null || value === '') return '—'
  return String(value)
}

function formatQuantity(value: number): string {
  return value.toLocaleString('en-IN')
}

function formatKg(value: number | null | undefined): string {
  if (value == null) return '—'
  return `${value.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} kg`
}

function formatBags(value: number): string {
  return `${formatQuantity(value)} ${value === 1 ? 'bag' : 'bags'}`
}

function formatPercent(value: number): string {
  return `${value.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`
}

function sourceKindLabel(kind: ShedGradingCardInputLine['sourceKind']): string {
  return kind === 'storage_to_shed' ? 'Storage→shed' : 'Direct entry'
}

/** Date-only Asia/Kolkata en-IN for `entryDate` (`YYYY-MM-DD`). */
function formatEntryDate(entryDate: string) {
  const parsed = new Date(`${entryDate}T00:00:00+05:30`)
  if (Number.isNaN(parsed.getTime())) return entryDate
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed)
}

function formatVoidedAt(iso: string | null) {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(date)
}

interface InfoBlockProps {
  label: string
  value: string | number
  icon?: LucideIcon
  valueClassName?: string
}

function InfoBlock({ label, value, icon: Icon, valueClassName }: InfoBlockProps) {
  return (
    <div className="space-y-0.5">
      <span className="text-muted-foreground flex items-center gap-1 text-[11px] font-medium tracking-wider uppercase">
        {Icon ? <Icon className="h-3 w-3" /> : null}
        {label}
      </span>
      <p className={cn('text-foreground text-sm font-semibold', valueClassName)}>{value}</p>
    </div>
  )
}

function ShedLotBreakdown({
  lots,
  showLotNumber,
  showSourceBalance,
}: {
  lots: ShedGatePassCardLot[]
  showLotNumber: boolean
  showSourceBalance: boolean
}) {
  const totals = useMemo(
    () =>
      lots.reduce(
        (acc, lot) => ({
          initial: acc.initial + lot.initialQuantity,
          current: acc.current + lot.currentQuantity,
        }),
        { initial: 0, current: 0 },
      ),
    [lots],
  )
  const colSpan = 3 + (showLotNumber ? 1 : 0) + (showSourceBalance ? 1 : 0)
  const totalLabelColSpan = showLotNumber ? 2 : 1
  const minWidth = showSourceBalance ? 'min-w-[560px]' : showLotNumber ? 'min-w-[440px]' : 'min-w-[360px]'

  return (
    <div className="space-y-1.5">
      <h4 className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
        Lot breakdown
      </h4>
      <div className="border-border/50 overflow-x-auto rounded-lg border">
        <table className={cn('w-full caption-bottom text-sm', minWidth)}>
          <thead className="border-border/50 bg-muted/50 border-b">
            <tr>
              <th className="text-muted-foreground h-8 px-2.5 text-left text-xs font-medium">Size</th>
              {showLotNumber ? (
                <th className="text-muted-foreground h-8 px-2.5 text-left text-xs font-medium">Lot no.</th>
              ) : null}
              <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium">Initial</th>
              <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium">Current</th>
              {showSourceBalance ? (
                <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium">
                  Source left
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {lots.length === 0 ? (
              <tr>
                <td
                  colSpan={colSpan}
                  className="text-muted-foreground px-2.5 py-3 text-center text-sm italic"
                >
                  No lots
                </td>
              </tr>
            ) : (
              lots.map((lot) => (
                <tr
                  key={lot.id}
                  className="border-border/40 hover:bg-muted/30 border-b transition-colors last:border-0"
                >
                  <td className="text-foreground px-2.5 py-1.5 font-medium">{lot.sizeLabel}</td>
                  {showLotNumber ? (
                    <td className="text-foreground px-2.5 py-1.5 font-mono text-sm tabular-nums">
                      {displayValue(lot.lotNumber)}
                    </td>
                  ) : null}
                  <td className="text-foreground px-2.5 py-1.5 text-right font-medium tabular-nums">
                    {formatQuantity(lot.initialQuantity)}
                  </td>
                  <td className="text-foreground px-2.5 py-1.5 text-right font-medium tabular-nums">
                    {formatQuantity(lot.currentQuantity)}
                  </td>
                  {showSourceBalance ? (
                    <td className="text-muted-foreground px-2.5 py-1.5 text-right tabular-nums">
                      {lot.sourceBalanceAfter == null
                        ? '—'
                        : formatQuantity(lot.sourceBalanceAfter)}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="border-border/50 bg-muted/30 border-t">
            <tr>
              <td
                colSpan={totalLabelColSpan}
                className="text-foreground px-2.5 py-1.5 text-sm font-semibold"
              >
                Total
              </td>
              <td className="text-foreground px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums">
                {formatQuantity(totals.initial)}
              </td>
              <td className="text-foreground px-2.5 py-1.5 text-right text-sm font-semibold tabular-nums">
                {formatQuantity(totals.current)}
              </td>
              {showSourceBalance ? <td className="px-2.5 py-1.5" /> : null}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

function ShedGradingBeforeAfter({
  inputs,
  outputs,
}: {
  inputs: ShedGradingCardInputLine[]
  outputs: ShedGradingCardOutputLine[]
}) {
  const showInputWeight = inputs.some((line) => line.weightTaken != null)
  const showOutputWeight = outputs.some((line) => line.weight != null)
  const inputQtyTotal = inputs.reduce((sum, line) => sum + line.quantityTaken, 0)
  const outputQtyTotal = outputs.reduce((sum, line) => sum + line.quantity, 0)
  const inputWeightTotal = showInputWeight
    ? inputs.reduce((sum, line) => sum + (line.weightTaken ?? 0), 0)
    : null
  const outputWeightTotal = showOutputWeight
    ? outputs.reduce((sum, line) => sum + (line.weight ?? 0), 0)
    : null
  const inputColSpan = showInputWeight ? 5 : 4
  const outputColSpan = showOutputWeight ? 3 : 2

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="space-y-1.5">
        <h4 className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
          Before grading
        </h4>
        <div className="border-border/50 overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[280px] caption-bottom text-sm">
            <thead className="border-border/50 bg-muted/50 border-b">
              <tr>
                <th className="text-muted-foreground h-8 px-2.5 text-left text-xs font-medium whitespace-nowrap">
                  Source
                </th>
                <th className="text-muted-foreground h-8 px-2.5 text-left text-xs font-medium whitespace-nowrap">
                  Kind
                </th>
                <th className="text-muted-foreground h-8 px-2.5 text-left text-xs font-medium whitespace-nowrap">
                  Size
                </th>
                <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium whitespace-nowrap">
                  Qty
                </th>
                {showInputWeight ? (
                  <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium whitespace-nowrap">
                    Weight
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {inputs.length === 0 ? (
                <tr>
                  <td
                    colSpan={inputColSpan}
                    className="text-muted-foreground px-2.5 py-3 text-center text-sm italic"
                  >
                    No source lines
                  </td>
                </tr>
              ) : (
                inputs.map((line) => (
                  <tr
                    key={line.id}
                    className="border-border/40 hover:bg-muted/30 border-b transition-colors last:border-0"
                  >
                    <td className="text-foreground px-2.5 py-1.5 font-mono text-sm font-medium tabular-nums">
                      #{formatQuantity(line.sourcePassNumber)}
                    </td>
                    <td className="text-muted-foreground px-2.5 py-1.5 text-sm whitespace-nowrap">
                      {sourceKindLabel(line.sourceKind)}
                    </td>
                    <td className="text-foreground px-2.5 py-1.5 font-medium">{line.sizeLabel}</td>
                    <td className="text-foreground px-2.5 py-1.5 text-right font-medium tabular-nums">
                      {formatQuantity(line.quantityTaken)}
                    </td>
                    {showInputWeight ? (
                      <td className="text-foreground px-2.5 py-1.5 text-right font-medium tabular-nums">
                        {formatKg(line.weightTaken)}
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
            {inputs.length > 0 ? (
              <tfoot className="border-border/60 bg-primary/5 border-t">
                <tr className="text-primary font-semibold">
                  <td
                    colSpan={3}
                    className="px-2.5 py-1.5 text-sm"
                  >
                    Total
                  </td>
                  <td className="px-2.5 py-1.5 text-right text-sm tabular-nums">
                    {formatQuantity(inputQtyTotal)}
                  </td>
                  {showInputWeight ? (
                    <td className="px-2.5 py-1.5 text-right text-sm tabular-nums">
                      {formatKg(inputWeightTotal)}
                    </td>
                  ) : null}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </div>

      <div className="space-y-1.5">
        <h4 className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
          After grading
        </h4>
        <div className="border-border/50 overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[180px] caption-bottom text-sm">
            <thead className="border-border/50 bg-muted/50 border-b">
              <tr>
                <th className="text-muted-foreground h-8 px-2.5 text-left text-xs font-medium">Size</th>
                <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium">Qty</th>
                {showOutputWeight ? (
                  <th className="text-muted-foreground h-8 px-2.5 text-right text-xs font-medium">Weight</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {outputs.length === 0 ? (
                <tr>
                  <td
                    colSpan={outputColSpan}
                    className="text-muted-foreground px-2.5 py-3 text-center text-sm italic"
                  >
                    No output lines
                  </td>
                </tr>
              ) : (
                outputs.map((line) => (
                  <tr
                    key={line.id}
                    className="border-border/40 hover:bg-muted/30 border-b transition-colors last:border-0"
                  >
                    <td className="text-foreground px-2.5 py-1.5 font-medium">{line.sizeLabel}</td>
                    <td className="text-foreground px-2.5 py-1.5 text-right font-medium tabular-nums">
                      {formatQuantity(line.quantity)}
                    </td>
                    {showOutputWeight ? (
                      <td className="text-foreground px-2.5 py-1.5 text-right font-medium tabular-nums">
                        {formatKg(line.weight)}
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
            {outputs.length > 0 ? (
              <tfoot className="border-border/60 bg-primary/5 border-t">
                <tr className="text-primary font-semibold">
                  <td className="px-2.5 py-1.5 text-sm">Total</td>
                  <td className="px-2.5 py-1.5 text-right text-sm tabular-nums">
                    {formatQuantity(outputQtyTotal)}
                  </td>
                  {showOutputWeight ? (
                    <td className="px-2.5 py-1.5 text-right text-sm tabular-nums">
                      {formatKg(outputWeightTotal)}
                    </td>
                  ) : null}
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </div>
    </div>
  )
}

function ShedGradingPerformance({
  totals,
}: {
  totals: NonNullable<ShedGatePassCardView['gradingTotals']>
}) {
  const gradedValue =
    totals.outputWeight != null ? formatKg(totals.outputWeight) : formatBags(totals.outputQuantity)
  const wastageValue =
    totals.wastageWeight != null
      ? formatKg(totals.wastageWeight)
      : formatBags(totals.wastageQuantity)
  const wastageAmount = totals.wastageWeight ?? totals.wastageQuantity
  const wastagePercent =
    totals.inputWeight != null && totals.inputWeight > 0 && totals.wastageWeight != null
      ? (totals.wastageWeight / totals.inputWeight) * 100
      : totals.inputQuantity > 0
        ? (totals.wastageQuantity / totals.inputQuantity) * 100
        : null
  const wastageBaseLabel = totals.inputWeight != null && totals.wastageWeight != null ? 'net' : 'bags'

  return (
    <div className="space-y-1.5">
      <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase">
        <Scale className="h-3.5 w-3.5" />
        Performance metrics
      </h4>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="border-primary/20 bg-primary/5 rounded-lg border px-3 py-2.5">
          <InfoBlock
            label="Total graded"
            value={gradedValue}
            icon={Scale}
            valueClassName="text-primary tabular-nums"
          />
          {totals.outputWeight != null ? (
            <p className="text-muted-foreground mt-1 text-xs">{formatBags(totals.outputQuantity)}</p>
          ) : null}
        </div>
        <div className="border-border/50 bg-muted/20 rounded-lg border px-3 py-2.5">
          <InfoBlock
            label="Grading wastage"
            value={wastageValue}
            icon={TriangleAlert}
            valueClassName={cn(
              'tabular-nums',
              wastageAmount > 0 && 'text-destructive',
              wastageAmount <= 0 && 'text-primary',
            )}
          />
          {totals.wastageWeight != null ? (
            <p className="text-muted-foreground mt-1 text-xs">{formatBags(totals.wastageQuantity)}</p>
          ) : null}
          {wastagePercent != null ? (
            <p className="text-muted-foreground mt-1 text-xs">
              {formatPercent(wastagePercent)} of incoming {wastageBaseLabel}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}

type ShedGatePassCardProps = {
  entry: ShedGatePassCardView
  onVoid?: (entry: ShedGatePassCardView) => void
}

export function ShedGatePassCard({ entry, onVoid }: ShedGatePassCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const totalCurrentBags = useMemo(
    () => entry.lots.reduce((sum, lot) => sum + lot.currentQuantity, 0),
    [entry.lots],
  )
  const bagLabel =
    entry.kind === 'shed-grading' && entry.gradingTotals
      ? `${formatQuantity(entry.gradingTotals.outputQuantity)} out · ${formatQuantity(entry.gradingTotals.inputQuantity)} in`
      : totalCurrentBags === entry.totalBags
        ? `${formatQuantity(entry.totalBags)} Bags`
        : `${formatQuantity(totalCurrentBags)} / ${formatQuantity(entry.totalBags)} Bags`
  const manualParchi = entry.manualParchiNumber?.trim()
  const varietyLabel = entry.varietyLabel?.trim() || null
  const remarks = entry.remarks?.trim() || '—'
  const isVoided = entry.status === 'voided'
  const voidReason = entry.voidedReason?.trim() || null
  const voidedOn = formatVoidedAt(entry.voidedAt)
  const documentPrefix =
    entry.kind === 'direct-entry-to-shed'
      ? 'DES'
      : entry.kind === 'shed-grading'
        ? 'GRD'
        : entry.kind === 'shed-dispatch'
          ? 'DSP'
          : 'SGP'
  const showLotNumber = entry.kind === 'storage-to-shed' || entry.kind === 'shed-dispatch'
  const showSourceBalance = entry.kind === 'storage-to-shed' || entry.kind === 'shed-dispatch'
  const canEdit = entry.kind !== 'shed-grading' && entry.kind !== 'shed-dispatch'
  const editTo =
    entry.kind === 'direct-entry-to-shed'
      ? ('/shed/direct-edit' as const)
      : ('/shed/edit' as const)
  const accentDotClass =
    entry.kind === 'direct-entry-to-shed'
      ? 'bg-sky-600 dark:bg-sky-400'
      : entry.kind === 'shed-grading'
        ? 'bg-emerald-600 dark:bg-emerald-400'
        : entry.kind === 'shed-dispatch'
          ? 'bg-rose-600 dark:bg-rose-400'
          : 'bg-amber-600 dark:bg-amber-400'
  const accentTextClass =
    entry.kind === 'direct-entry-to-shed'
      ? 'text-sky-700 dark:text-sky-400'
      : entry.kind === 'shed-grading'
        ? 'text-emerald-700 dark:text-emerald-400'
        : entry.kind === 'shed-dispatch'
          ? 'text-rose-700 dark:text-rose-400'
          : 'text-amber-700 dark:text-amber-400'

  return (
    <Card
      size="sm"
      className={cn(
        'border-border/60 gap-2 overflow-hidden py-2',
        isVoided ? 'bg-muted/20 border-dashed opacity-80' : 'card-hover',
      )}
    >
      <CardHeader
        className={cn(
          'flex flex-col gap-1.5 border-b pb-2 sm:flex-row sm:items-start sm:justify-between',
          isVoided ? 'border-border/30 bg-muted/30' : 'border-border/40 bg-muted/10',
        )}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle
              className={cn('flex items-center gap-2 text-lg', isVoided && 'text-muted-foreground')}
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  isVoided ? 'bg-muted-foreground/50' : accentDotClass,
                )}
              />
              {documentPrefix}{' '}
              <span
                className={cn(
                  'font-mono tabular-nums',
                  isVoided
                    ? 'text-muted-foreground decoration-muted-foreground/60 line-through'
                    : accentTextClass,
                )}
              >
                #{formatQuantity(entry.gatePassNumber)}
              </span>
            </CardTitle>
            {isVoided ? (
              <Badge variant="secondary" className="bg-muted text-muted-foreground gap-1">
                <Ban className="size-3 shrink-0" aria-hidden />
                Voided
              </Badge>
            ) : null}
            {manualParchi ? (
              <Badge
                variant="outline"
                className={cn(
                  'font-mono text-xs uppercase tabular-nums',
                  isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
                )}
              >
                Manual: {manualParchi}
              </Badge>
            ) : null}
          </div>
          <CardDescription className="text-xs sm:whitespace-nowrap">
            Entry {formatEntryDate(entry.entryDate)}
            {entry.displayDate ? ` · System ${entry.displayDate}` : null}
            {isVoided && voidedOn ? <> · Voided {voidedOn}</> : null}
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {entry.stockFilterLabel ? (
            <Badge
              variant="outline"
              className={cn(
                'max-w-36 truncate text-xs',
                isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
              )}
              title={entry.stockFilterLabel}
            >
              {entry.stockFilterLabel}
            </Badge>
          ) : null}
          <Badge
            variant="outline"
            className={cn(
              'text-xs',
              isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
            )}
            title={entry.commodityLabel}
          >
            {entry.commodityLabel}
          </Badge>
          {varietyLabel ? (
            <Badge
              variant="outline"
              className={cn(
                'max-w-36 truncate text-xs',
                isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
              )}
              title={varietyLabel}
            >
              {varietyLabel}
            </Badge>
          ) : null}
          {entry.kind !== 'shed-dispatch' ? (
            <Badge
              variant="outline"
              className={cn(
                'text-xs',
                isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
              )}
              title={entry.shedOptionLabel}
            >
              {entry.shedOptionLabel}
            </Badge>
          ) : null}
          {entry.dispatchMeta ? (
            <Badge
              variant="outline"
              className={cn(
                'max-w-40 truncate text-xs uppercase tabular-nums',
                isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
              )}
              title={entry.dispatchMeta.truckNumber}
            >
              {entry.dispatchMeta.truckNumber}
            </Badge>
          ) : null}
          <Badge
            variant="outline"
            className={cn(
              'text-xs tabular-nums',
              isVoided ? 'border-border/40 bg-muted/40 text-muted-foreground' : 'bg-background',
            )}
          >
            {bagLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent
        className={cn(isVoided && !isExpanded && !voidReason ? 'hidden' : 'pt-2')}
      >
        {isVoided && !isExpanded ? (
          voidReason ? (
            <div className="border-border/40 bg-muted/25 flex w-full items-start gap-2.5 rounded-lg border border-dashed px-3 py-2.5">
              <FileText className="text-muted-foreground mt-0.5 size-3.5 shrink-0" aria-hidden />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-muted-foreground text-xs font-medium">Void remarks</p>
                <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-wrap italic">
                  {voidReason}
                </p>
              </div>
            </div>
          ) : null
        ) : (
          <>
            {!isVoided ? (
              entry.kind === 'shed-dispatch' && entry.dispatchMeta ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <InfoBlock label="Party" value={entry.farmerName} icon={User} />
                  <InfoBlock
                    label="Route"
                    value={`${entry.dispatchMeta.fromLocation} → ${entry.dispatchMeta.toLocation}`}
                  />
                  <InfoBlock
                    label="Truck"
                    value={entry.dispatchMeta.truckNumber}
                    valueClassName="uppercase tabular-nums"
                  />
                  <InfoBlock label="Variety" value={varietyLabel ?? '—'} icon={Sprout} />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <InfoBlock label="Farmer" value={entry.farmerName} icon={User} />
                  <InfoBlock
                    label="Account"
                    value={`#${entry.accountNumber}`}
                    valueClassName="tabular-nums"
                  />
                  <InfoBlock label="Variety" value={varietyLabel ?? '—'} icon={Sprout} />
                  <InfoBlock label="Shed" value={entry.shedOptionLabel} icon={Warehouse} />
                </div>
              )
            ) : null}

            {isExpanded ? (
              <div
                className={cn(
                  'animate-in fade-in slide-in-from-top-4 duration-300',
                  !isVoided && 'mt-3',
                )}
              >
                {!isVoided ? <Separator className="mb-3" /> : null}
                <div className="space-y-3">
                  {entry.kind === 'shed-grading' ? (
                    <>
                      <ShedGradingBeforeAfter
                        inputs={entry.gradingInputs ?? []}
                        outputs={entry.gradingOutputs ?? []}
                      />
                      {entry.gradingTotals ? (
                        <ShedGradingPerformance totals={entry.gradingTotals} />
                      ) : null}
                    </>
                  ) : (
                    <ShedLotBreakdown
                      lots={entry.lots}
                      showLotNumber={showLotNumber}
                      showSourceBalance={showSourceBalance}
                    />
                  )}

                  <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
                    <div>
                      <h4 className="text-foreground mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
                        <User className={cn('h-3.5 w-3.5', accentTextClass)} />
                        Farmer information
                      </h4>
                      <div className="border-border/50 bg-muted/20 grid grid-cols-2 gap-2 rounded-lg border px-3 py-2.5">
                        <InfoBlock label="Name" value={entry.farmerName} />
                        <InfoBlock label="Mobile" value={displayValue(entry.farmerPhone)} />
                        <div className="col-span-2">
                          <InfoBlock label="Address" value={displayValue(entry.farmerAddress)} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-foreground mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
                        <FileText className={cn('h-3.5 w-3.5', accentTextClass)} />
                        {isVoided ? 'Void remarks' : 'Remarks'}
                      </h4>
                      <div className="border-border/50 bg-muted/20 rounded-lg border px-3 py-2.5">
                        <p
                          className={cn(
                            'text-sm',
                            isVoided
                              ? voidReason
                                ? 'text-muted-foreground italic'
                                : 'text-muted-foreground italic'
                              : remarks === '—'
                                ? 'text-muted-foreground italic'
                                : 'text-foreground',
                          )}
                        >
                          {isVoided ? voidReason || '—' : remarks}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-border/50 bg-muted/20 grid grid-cols-2 gap-2 rounded-lg border px-3 py-2.5">
                    <InfoBlock
                      label="Entry date"
                      value={formatEntryDate(entry.entryDate)}
                      icon={Calendar}
                    />
                    {entry.createdByName ? (
                      <InfoBlock label="Created by" value={entry.createdByName} />
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}
      </CardContent>

      <CardFooter
        className={cn(
          'flex items-center justify-between border-t px-3 py-2',
          isVoided ? 'border-border/30 bg-muted/30' : 'border-border/40 bg-muted/10',
        )}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded((open) => !open)}
          aria-expanded={isExpanded}
          className="text-muted-foreground hover:text-foreground h-8 min-w-0 shrink px-2 text-xs sm:px-3"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="mr-1.5 h-4 w-4 shrink-0 sm:mr-2" />
              <span className="truncate sm:hidden">Less</span>
              <span className="hidden truncate sm:inline">View less</span>
            </>
          ) : (
            <>
              <ChevronDown className="mr-1.5 h-4 w-4 shrink-0 sm:mr-2" />
              <span className="truncate sm:hidden">Details</span>
              <span className="hidden truncate sm:inline">View full details</span>
            </>
          )}
        </Button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {onVoid && !isVoided ? (
            <Button
              variant="destructive"
              size="icon-sm"
              aria-label={`Void ${documentPrefix} ${entry.gatePassNumber}`}
              title={
                documentPrefix === 'DES'
                  ? 'Void direct shed entry'
                  : documentPrefix === 'GRD'
                    ? 'Void shed grading'
                    : 'Void gate pass'
              }
              onClick={() => onVoid(entry)}
            >
              <Ban />
            </Button>
          ) : null}
          {canEdit ? (
            <Button
              nativeButton={false}
              variant="outline"
              size="sm"
              className="bg-background h-8 px-2 sm:px-3"
              aria-label="Edit"
              disabled={isVoided}
              render={<Link to={editTo} search={{ gatePassId: entry.id }} />}
            >
              <Pencil className="h-3.5 w-3.5 sm:mr-2" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  )
}

export function ShedGatePassCardSkeleton() {
  return (
    <Card size="sm" className="border-border/60 gap-2 overflow-hidden py-2">
      <CardHeader className="border-border/40 bg-muted/10 flex flex-col gap-1.5 border-b pb-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-40" />
          </div>
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-14 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-1">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-5 w-full max-w-28" />
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="border-border/40 bg-muted/10 flex items-center justify-between border-t px-3 py-2">
        <Skeleton className="h-8 w-32" />
      </CardFooter>
    </Card>
  )
}
