import type { ReactNode } from 'react'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Package2,
  Scale,
  Sprout,
  TriangleAlert,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import type { ShedGradingFormValues } from '@/features/shed/schemas/shed-grading-form-types'
import {
  getActiveGradingQuantityRows,
  gradingRowBagWeightKg,
  gradingRowNetProductKg,
  gradingTotalWeightKg,
  sumGradingBags,
} from '@/features/shed/schemas/shed-grading-form-types'
import {
  formatGradingCount,
  formatGradingKg,
  formatGradingReviewDate,
} from '@/features/shed/utils/grading-formatters'
import type { GradingSourcePass } from '@/features/shed/utils/grading-source-pass'
import { aggregateGradingSourceSizeLots } from '@/features/shed/utils/grading-source-pass'
import { cn } from '@/lib/utils'

export type ShedGradingReviewContentProps = {
  values: ShedGradingFormValues
  farmerLabel: string
  varietyLabel: string
  commodityLabel: string
  selectedGatePasses: GradingSourcePass[]
  bagSizeLabelById: Map<string, string>
  gatePassNoLabel?: string
}

type ShedGradingSummarySheetProps = ShedGradingReviewContentProps & {
  open: boolean
  onOpenChange: (open: boolean) => void
  submitting?: boolean
  onBack: () => void
  onSubmit: () => void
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

export function ShedGradingReviewContent({
  values,
  farmerLabel,
  varietyLabel,
  commodityLabel,
  selectedGatePasses,
  bagSizeLabelById,
  gatePassNoLabel = 'New',
}: ShedGradingReviewContentProps) {
  const rows = getActiveGradingQuantityRows(values.quantities)
  const totalBags = sumGradingBags(rows)
  const totalWeightKg = gradingTotalWeightKg(rows)
  const totalBardana = rows.reduce((sum, row) => sum + gradingRowBagWeightKg(row), 0)
  const totalGradedNet = rows.reduce((sum, row) => sum + gradingRowNetProductKg(row), 0)
  const inputSizeLots = aggregateGradingSourceSizeLots(selectedGatePasses)
  const incomingBags = inputSizeLots.reduce((sum, lot) => sum + lot.quantity, 0)
  const hasIncomingWeight = inputSizeLots.some((lot) => lot.weightKg != null)
  const incomingWeightTotal = inputSizeLots.reduce<number>(
    (sum, lot) => sum + (lot.weightKg ?? 0),
    0,
  )
  const wastageBags = values.wastageQuantity ?? 0
  const wastagePct = incomingBags > 0 ? (wastageBags / incomingBags) * 100 : 0

  return (
    <div className="space-y-7">
      <div className="space-y-2">
            <SectionLabel icon={ClipboardList}>Selection</SectionLabel>
            <SummaryCard>
              <DetailRow label="Farmer" value={farmerLabel || '—'} />
              <DetailRow label="Commodity" value={commodityLabel || '—'} />
              <DetailRow label="Variety" value={varietyLabel || '—'} icon={Sprout} />
              <DetailRow
                label="Grading no."
                value={gatePassNoLabel}
                valueClassName="font-mono tabular-nums"
              />
            </SummaryCard>
          </div>

          <div className="space-y-2">
            <SectionLabel icon={Truck}>Source shed gate passes</SectionLabel>
            {selectedGatePasses.length === 0 ? (
              <div className="border-border/50 bg-muted/15 rounded-xl border border-dashed px-4 py-6 text-center">
                <p className="text-muted-foreground text-sm">No shed gate passes selected.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-muted-foreground text-xs">
                  {formatGradingCount(selectedGatePasses.length)} pass
                  {selectedGatePasses.length === 1 ? '' : 'es'}:{' '}
                  {selectedGatePasses
                    .map((gp) => `#${gp.gatePassNumber}`)
                    .join(', ')}
                </p>
                <div className="border-border/50 overflow-x-auto rounded-xl border">
                  <table className="w-full min-w-[280px] caption-bottom text-sm">
                    <thead className="border-border/50 bg-muted/50 border-b">
                      <tr>
                        <th className="text-muted-foreground h-9 px-3 text-left text-xs font-medium">
                          Size
                        </th>
                        <th className="text-muted-foreground h-9 px-3 text-right text-xs font-medium">
                          Qty
                        </th>
                        <th className="text-muted-foreground h-9 px-3 text-right text-xs font-medium">
                          Weight
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {inputSizeLots.map((lot) => (
                        <tr
                          key={lot.commoditySizeId}
                          className="border-border/40 border-b last:border-0"
                        >
                          <td className="px-3 py-2.5 font-medium">{lot.sizeLabel}</td>
                          <td className="px-3 py-2.5 text-right font-medium tabular-nums">
                            {formatGradingCount(lot.quantity)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-medium tabular-nums">
                            {lot.weightKg == null ? (
                              '—'
                            ) : (
                              <>
                                {formatGradingKg(lot.weightKg)}
                                <span className="text-muted-foreground ml-1 text-xs font-normal">
                                  kg
                                </span>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <SummaryCard>
                  <DetailRow
                    label="Total input bags"
                    value={formatGradingCount(incomingBags)}
                    valueClassName="font-semibold tabular-nums"
                  />
                  <DetailRow
                    label="Input weight"
                    value={
                      hasIncomingWeight ? (
                        <>
                          {formatGradingKg(incomingWeightTotal)}
                          <span className="text-muted-foreground ml-1 text-xs font-normal">
                            kg
                          </span>
                        </>
                      ) : (
                        '—'
                      )
                    }
                    valueClassName="font-semibold tabular-nums"
                  />
                </SummaryCard>
              </div>
            )}
          </div>

          <div className="border-border/40 bg-muted/30 flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="border-primary/20 bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg border">
                <Package2 className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight">Grading details</p>
                <p className="text-muted-foreground mt-0.5 flex items-center gap-1 text-[11px]">
                  <Calendar className="size-3 shrink-0" />
                  {formatGradingReviewDate(values.date)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              {values.manualParchiNumber.trim() ? (
                <Badge variant="outline" className="h-5 px-1.5 font-mono text-[10px]">
                  #{values.manualParchiNumber.trim()}
                </Badge>
              ) : null}
              <Badge className="h-5 px-2 text-[11px]">{formatGradingCount(totalBags)} bags</Badge>
            </div>
          </div>

          <div className="space-y-2">
            <SectionLabel icon={Calendar}>General</SectionLabel>
            <SummaryCard>
              <DetailRow
                label="Date"
                value={formatGradingReviewDate(values.date)}
                icon={Calendar}
              />
              <DetailRow
                label="Manual gate pass"
                value={
                  values.manualParchiNumber.trim()
                    ? `#${values.manualParchiNumber.trim()}`
                    : '—'
                }
              />
            </SummaryCard>
          </div>

          <div className="space-y-2">
            <SectionLabel icon={Package2}>Graded quantities</SectionLabel>
            {rows.length > 0 ? (
              <div className="border-border/50 overflow-hidden rounded-xl border">
                <table className="w-full caption-bottom text-sm">
                  <thead className="border-border/50 bg-muted/50 border-b">
                    <tr>
                      <th className="text-muted-foreground h-9 px-3 text-left text-xs font-medium">
                        Size
                      </th>
                      <th className="text-muted-foreground h-9 px-3 text-right text-xs font-medium">
                        Qty
                      </th>
                      <th className="text-muted-foreground h-9 px-3 text-left text-xs font-medium">
                        Type
                      </th>
                      <th className="text-muted-foreground h-9 px-3 text-right text-xs font-medium">
                        wt (kg)/bag
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr
                        key={`${row.size}-${index}`}
                        className="border-border/40 border-b last:border-0"
                      >
                        <td className="px-3 py-2.5 font-medium">
                          {bagSizeLabelById.get(row.size) ?? row.size}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatGradingCount(row.qty ?? 0)}
                        </td>
                        <td className="text-muted-foreground px-3 py-2.5">{row.bagType}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {row.weight != null ? (
                            <>
                              {formatGradingKg(row.weight)}
                              <span className="text-muted-foreground ml-0.5 text-xs">kg</span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="border-border/50 bg-muted/15 rounded-xl border border-dashed px-4 py-6 text-center">
                <p className="text-muted-foreground text-sm">No bag quantities entered.</p>
              </div>
            )}

            <SummaryCard className="mt-3">
              <DetailRow
                label="Total graded bags"
                value={formatGradingCount(totalBags)}
                valueClassName="font-semibold tabular-nums"
              />
              <DetailRow
                label="Total weight"
                value={
                  <>
                    {formatGradingKg(totalWeightKg)}
                    <span className="text-muted-foreground ml-1 text-xs font-normal">kg</span>
                  </>
                }
                valueClassName="font-semibold tabular-nums"
              />
              <DetailRow
                label="Bardana weight"
                value={
                  <>
                    − {formatGradingKg(totalBardana)}
                    <span className="text-muted-foreground ml-1 text-xs font-normal">kg</span>
                  </>
                }
                valueClassName="text-destructive font-semibold tabular-nums"
              />
              <DetailRow
                label="Net grading weight"
                value={
                  <>
                    {formatGradingKg(totalGradedNet)}
                    <span className="text-muted-foreground ml-1 text-xs font-normal">kg</span>
                  </>
                }
                valueClassName="text-primary font-semibold tabular-nums"
              />
            </SummaryCard>
          </div>

          <div className="space-y-2">
            <SectionLabel icon={Scale}>Wastage</SectionLabel>
            <SummaryCard>
              <DetailRow
                label="Input bags"
                value={formatGradingCount(incomingBags)}
                valueClassName="font-semibold tabular-nums"
              />
              <DetailRow
                label="Graded bags"
                value={formatGradingCount(totalBags)}
                valueClassName="font-semibold tabular-nums"
              />
              <DetailRow
                label="Wastage bags"
                value={formatGradingCount(wastageBags)}
                icon={TriangleAlert}
                valueClassName={cn(
                  'font-semibold tabular-nums',
                  wastageBags > 0 && 'text-destructive',
                  wastageBags <= 0 && 'text-primary',
                )}
              />
              <DetailRow
                label="Wastage"
                value={`${formatGradingKg(wastagePct)}% of input bags`}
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

export function ShedGradingSummarySheet({
  open,
  onOpenChange,
  values,
  farmerLabel,
  varietyLabel,
  commodityLabel,
  selectedGatePasses,
  bagSizeLabelById,
  gatePassNoLabel = 'New',
  submitting = false,
  onBack,
  onSubmit,
}: ShedGradingSummarySheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 sm:max-w-md"
        showCloseButton={false}
      >
        <SheetHeader className="border-border shrink-0 border-b px-4 py-4">
          <SheetTitle className="font-heading flex items-center gap-2 text-base">
            <ClipboardCheck className="text-primary size-4" />
            Review grading
          </SheetTitle>
          <SheetDescription>
            Verify bag counts and details before confirming.
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
          <ShedGradingReviewContent
            values={values}
            farmerLabel={farmerLabel}
            varietyLabel={varietyLabel}
            commodityLabel={commodityLabel}
            selectedGatePasses={selectedGatePasses}
            bagSizeLabelById={bagSizeLabelById}
            gatePassNoLabel={gatePassNoLabel}
          />
        </div>

        <SheetFooter className="border-border flex-row gap-2.5 border-t px-4 py-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={onBack}
            disabled={submitting}
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 gap-1.5"
            onClick={onSubmit}
            disabled={submitting}
          >
            <CheckCircle2 className="size-3.5" />
            {submitting ? 'Submitting…' : 'Confirm & submit'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
