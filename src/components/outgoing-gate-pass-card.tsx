import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Ban,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Package,
  Pencil,
  Printer,
  Truck,
  User,
  type LucideIcon,
} from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { TransferGatePassBadge } from '@/components/transfer-gate-pass-badge'
import { usePrintOutgoingGatePassPdf } from '@/features/outgoing/hooks/use-print-outgoing-gate-pass-pdf'
import type {
  OutgoingGatePassLotDetails,
  OutgoingGatePassSummary,
} from '@/features/outgoing/types'
import { cn } from '@/lib/utils'

const EMPTY = '—'

function formatQty(value: number) {
  return value.toLocaleString('en-IN')
}

/** Date-only Asia/Kolkata en-IN for gate pass `entryDate` (`YYYY-MM-DD`). */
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

const InfoBlock = ({ label, value, icon: Icon, valueClassName }: InfoBlockProps) => (
  <div className="space-y-1.5">
    <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase">
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {label}
    </span>
    <p className={cn('text-foreground text-sm font-semibold', valueClassName)}>{value}</p>
  </div>
)

interface SummaryFieldProps {
  label: string
  value: string | number
  icon?: LucideIcon
  valueClassName?: string
}

const SummaryField = ({ label, value, icon: Icon, valueClassName }: SummaryFieldProps) => (
  <div className="min-w-0 space-y-1">
    <p className="text-muted-foreground text-xs">{label}</p>
    <p
      className={cn(
        'text-foreground flex min-w-0 items-center gap-1.5 text-sm font-semibold',
        valueClassName,
      )}
      title={typeof value === 'string' ? value : String(value)}
    >
      {Icon ? <Icon className="text-muted-foreground size-3.5 shrink-0" aria-hidden /> : null}
      <span className="truncate">{value}</span>
    </p>
  </div>
)

type BreakdownRow = {
  key: string
  size: string
  variety: string
  location: string
  refGatePassNo: number
  available: number | null
  issued: number
}

function buildBreakdownRows(lots: OutgoingGatePassLotDetails[]): BreakdownRow[] {
  return lots.map((lot) => ({
    key: lot.id,
    size: lot.sizeLabel,
    variety: lot.varietyLabel?.trim() || EMPTY,
    location: lot.locationLabel?.trim() || EMPTY,
    refGatePassNo: lot.sourceGatePassNumber,
    available:
      lot.sourceBalanceAfter != null ? lot.sourceBalanceAfter + lot.quantity : null,
    issued: lot.quantity,
  }))
}

function OutgoingDetailedBreakdown({ rows }: { rows: BreakdownRow[] }) {
  const totals = rows.reduce(
    (acc, row) => ({
      available: acc.available + (row.available ?? 0),
      issued: acc.issued + row.issued,
      hasAvailable: acc.hasAvailable || row.available != null,
    }),
    { available: 0, issued: 0, hasAvailable: false },
  )

  return (
    <div className="space-y-3">
      <h4 className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
        Detailed breakdown
      </h4>
      <div className="border-border/50 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[640px] caption-bottom text-sm">
          <thead className="border-border/50 bg-muted/50 border-b">
            <tr>
              <th className="text-muted-foreground h-10 px-3 text-left font-medium">Size</th>
              <th className="text-muted-foreground h-10 px-3 text-left font-medium">Variety</th>
              <th className="text-muted-foreground h-10 px-3 text-left font-medium">Location</th>
              <th className="text-muted-foreground h-10 px-3 text-left font-medium">Ref</th>
              <th className="text-muted-foreground h-10 px-3 text-right font-medium">Avail</th>
              <th className="text-muted-foreground h-10 px-3 text-right font-medium">Issued</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.key}
                className="border-border/40 hover:bg-muted/30 border-b transition-colors last:border-0"
              >
                <td className="text-foreground px-3 py-2.5 font-medium">{row.size}</td>
                <td className="text-foreground px-3 py-2.5">{row.variety}</td>
                <td className="text-foreground px-3 py-2.5 font-mono text-sm">{row.location}</td>
                <td className="px-3 py-2.5">
                  <span className="text-foreground inline-flex items-center gap-1.5 font-mono text-sm tabular-nums">
                    <span className="bg-rose-700 dark:bg-rose-500 h-2 w-2 shrink-0 rounded-full" />#
                    {row.refGatePassNo.toLocaleString('en-IN')}
                  </span>
                </td>
                <td className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                  {row.available != null ? formatQty(row.available) : EMPTY}
                </td>
                <td className="text-destructive px-3 py-2.5 text-right font-medium tabular-nums">
                  {formatQty(row.issued)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-border/50 bg-muted/30 border-t">
            <tr>
              <td colSpan={4} className="text-destructive px-3 py-2.5 text-sm font-semibold">
                Total
              </td>
              <td className="text-destructive px-3 py-2.5 text-right text-sm font-semibold tabular-nums">
                {totals.hasAvailable ? formatQty(totals.available) : EMPTY}
              </td>
              <td className="text-destructive px-3 py-2.5 text-right text-sm font-semibold tabular-nums">
                {formatQty(totals.issued)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

type OutgoingGatePassCardProps = {
  gatePass: OutgoingGatePassSummary
  onVoid?: (gatePass: OutgoingGatePassSummary) => void
}

export function OutgoingGatePassCard({ gatePass, onVoid }: OutgoingGatePassCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { printGatePass, isPrinting } = usePrintOutgoingGatePassPdf()

  const isVoided = gatePass.status === 'voided'
  const isTransfer = gatePass.isStockTransfer
  const manualParchi = gatePass.manualParchiNumber?.trim() || null
  const truckNumber = gatePass.truckNumber?.trim() || null
  const fromLocation = gatePass.fromLocation?.trim() || null
  const toLocation = gatePass.toLocation?.trim() || null
  const hasRouteDetails = Boolean(fromLocation || toLocation || truckNumber)
  const entryRemarks = gatePass.remarks?.trim() || EMPTY
  const hasRemarks = entryRemarks !== EMPTY
  const voidReason = gatePass.voidedReason?.trim() || null
  const voidedOn = formatVoidedAt(gatePass.voidedAt)
  const primaryVariety =
    gatePass.lots.find((lot) => lot.varietyLabel?.trim())?.varietyLabel?.trim() ||
    gatePass.commodityLabel ||
    EMPTY

  const breakdownRows = useMemo(
    () => buildBreakdownRows(gatePass.lots),
    [gatePass.lots],
  )

  const mutedBadge = isVoided
    ? 'border-border/40 bg-muted/40 text-muted-foreground'
    : 'bg-background'

  return (
    <Card
      className={cn(
        'border-border/60 overflow-hidden',
        isVoided ? 'bg-muted/20 border-dashed opacity-80' : 'card-hover',
      )}
    >
      <CardHeader
        className={cn(
          'flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start sm:justify-between',
          isVoided ? 'border-border/30 bg-muted/30' : 'border-border/40 bg-muted/10',
        )}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle
              className={cn(
                'flex items-center gap-2 text-lg',
                isVoided && 'text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  isVoided
                    ? 'bg-muted-foreground/50'
                    : 'bg-rose-700 dark:bg-rose-500',
                )}
              />
              OGP{' '}
              <span
                className={cn(
                  'font-mono tabular-nums',
                  isVoided
                    ? 'text-muted-foreground decoration-muted-foreground/60 line-through'
                    : 'text-rose-700 dark:text-rose-400',
                )}
              >
                #{gatePass.gatePassNumber.toLocaleString('en-IN')}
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
                  'max-w-40 truncate font-mono text-xs uppercase tabular-nums',
                  mutedBadge,
                )}
                title={manualParchi}
              >
                Manual: {manualParchi}
              </Badge>
            ) : null}
          </div>
          <CardDescription className="text-xs">
            {gatePass.displayDate}
            {isVoided && voidedOn ? <> · Voided {voidedOn}</> : null}
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {gatePass.stockFilterLabel ? (
            <Badge
              variant="outline"
              className={cn('max-w-36 truncate text-xs', mutedBadge)}
              title={gatePass.stockFilterLabel}
            >
              {gatePass.stockFilterLabel}
            </Badge>
          ) : null}
          <Badge
            variant="outline"
            className={cn('max-w-36 truncate text-xs', mutedBadge)}
            title={primaryVariety}
          >
            {primaryVariety}
          </Badge>
          {isTransfer ? (
            <TransferGatePassBadge
              bagCount={gatePass.totalBags}
              typeLabel="Outgoing-transfer"
              tone="outgoing"
            />
          ) : (
            <Badge variant="outline" className={cn('text-xs tabular-nums', mutedBadge)}>
              {formatQty(gatePass.totalBags)}{' '}
              {gatePass.totalBags === 1 ? 'Bag issued' : 'Bags issued'}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent
        className={cn(isVoided && !isExpanded && !voidReason ? 'hidden' : 'pt-5')}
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
              <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
                <SummaryField
                  label="Farmer"
                  value={`${gatePass.farmerName} (#${gatePass.accountNumber})`}
                  icon={User}
                />
                <SummaryField
                  label="Date"
                  value={formatEntryDate(gatePass.entryDate)}
                  icon={Calendar}
                />
                <SummaryField label="Variety" value={primaryVariety} icon={Package} />
                <SummaryField
                  label="Truck No"
                  value={truckNumber || EMPTY}
                  icon={Truck}
                  valueClassName="font-mono uppercase tabular-nums"
                />
                {fromLocation ? <SummaryField label="From" value={fromLocation} /> : null}
                {toLocation ? <SummaryField label="To" value={toLocation} /> : null}
              </div>
            ) : null}

            {isExpanded ? (
              <div
                className={cn(
                  'animate-in fade-in slide-in-from-top-4 duration-300',
                  !isVoided && 'mt-6',
                )}
              >
                {!isVoided ? <Separator className="mb-6" /> : null}
                <div className="space-y-6">
                  <OutgoingDetailedBreakdown rows={breakdownRows} />

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div>
                      <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                        <User className="h-4 w-4 text-rose-700 dark:text-rose-500" />
                        Farmer information
                      </h4>
                      <div className="border-border/50 bg-muted/20 grid grid-cols-2 gap-4 rounded-xl border p-4">
                        <InfoBlock label="Name" value={gatePass.farmerName} />
                        <InfoBlock label="Mobile" value={gatePass.farmerPhone ?? EMPTY} />
                        <div className="col-span-2">
                          <InfoBlock
                            label="Address"
                            value={gatePass.farmerAddress || EMPTY}
                          />
                        </div>
                      </div>
                    </div>

                    {hasRouteDetails ? (
                      <div>
                        <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                          <Truck className="h-4 w-4 text-rose-700 dark:text-rose-500" />
                          Route &amp; vehicle
                        </h4>
                        <div className="border-border/50 bg-muted/20 grid grid-cols-2 gap-4 rounded-xl border p-4">
                          {fromLocation ? (
                            <InfoBlock label="From" value={fromLocation} />
                          ) : null}
                          {toLocation ? <InfoBlock label="To" value={toLocation} /> : null}
                          {truckNumber ? (
                            <InfoBlock
                              label="Truck"
                              value={truckNumber}
                              valueClassName="font-mono uppercase tabular-nums"
                            />
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div>
                    <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                      <FileText className="h-4 w-4 text-rose-700 dark:text-rose-500" />
                      Remarks
                    </h4>
                    <div className="border-border/50 bg-muted/20 rounded-xl border p-4">
                      <p
                        className={cn(
                          'text-sm whitespace-pre-wrap',
                          hasRemarks
                            ? 'text-foreground'
                            : 'text-muted-foreground italic',
                        )}
                      >
                        {entryRemarks}
                      </p>
                    </div>
                  </div>

                  <div className="border-border/50 bg-muted/20 rounded-xl border p-4">
                    <InfoBlock label="Created by" value={gatePass.createdByName} />
                  </div>

                  {isVoided ? (
                    <div className="border-border/40 bg-muted/20 rounded-xl border border-dashed p-4">
                      <InfoBlock
                        label={voidedOn ? `Voided on ${voidedOn}` : 'Voided'}
                        value={voidReason || 'No reason given'}
                      />
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </>
        )}
      </CardContent>

      <CardFooter
        className={cn(
          'flex items-center justify-between gap-2 border-t px-3 py-3 sm:px-4',
          isVoided ? 'border-border/30 bg-muted/30' : 'border-border/40 bg-muted/10',
        )}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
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
              aria-label={`Void gate pass ${gatePass.gatePassNumber}`}
              title="Void gate pass"
              onClick={() => onVoid(gatePass)}
            >
              <Ban />
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="icon-sm"
            className="bg-background"
            aria-label="Print"
            title="Print"
            disabled={isPrinting}
            onClick={() => void printGatePass(gatePass)}
          >
            {isPrinting ? <Loader2 className="animate-spin" /> : <Printer />}
          </Button>
          {!isTransfer ? (
            <Button
              nativeButton={false}
              variant="outline"
              size="sm"
              className="bg-background h-8 px-2 sm:px-3"
              aria-label="Edit"
              disabled={isVoided}
              render={
                <Link to="/outgoing/edit" search={{ gatePassId: gatePass.id }} />
              }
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

export function OutgoingGatePassCardSkeleton() {
  return (
    <Card className="border-border/60 overflow-hidden">
      <CardHeader className="border-border/40 bg-muted/10 flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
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
      <CardContent className="pt-5">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-5 w-full max-w-28" />
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter className="border-border/40 bg-muted/10 flex items-center justify-between gap-2 border-t px-3 py-3 sm:px-4">
        <Skeleton className="h-8 w-20 sm:w-32" />
      </CardFooter>
    </Card>
  )
}
