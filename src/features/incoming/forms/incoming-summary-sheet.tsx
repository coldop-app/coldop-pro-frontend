import type { ReactNode } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Package2,
  Scale,
  User2,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { IncomingFormValues } from '@/features/incoming/types';
import {
  billingAmount,
  billingQuantity,
  lotTotalsFromQuantities,
} from '@/features/incoming/wizard/charge-amount';
import { formatInr } from '@/features/finances/shared/format-currency';
import type { RateUnit } from '@/features/people/types';
import { cn } from '@/lib/utils';

export type IncomingSummaryValues = IncomingFormValues;

type IncomingSummarySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  values: IncomingSummaryValues | null;
  farmerLabel: string;
  costPerBag?: number;
  rateUnit?: RateUnit;
  commodityLabel?: string;
  varietyLabel?: string;
  stockFilterLabel?: string;
  sizeLabelById?: Map<string, string>;
  chamberLabelById?: Map<string, string>;
  showCommodity?: boolean;
  enableWeightTracking?: boolean;
  onBack: () => void;
  onSubmit: () => void;
  canSubmit: boolean;
  isSubmitting: boolean;
  submitLabel?: string;
};

function formatReviewDate(iso: string) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function DetailRow({
  label,
  value,
  icon: Icon,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="text-muted-foreground flex shrink-0 items-center gap-1.5 text-xs">
        {Icon && <Icon className="size-3.5 shrink-0" />}
        {label}
      </span>
      <span className={cn('text-foreground text-right text-sm font-medium', valueClassName)}>
        {value ?? '—'}
      </span>
    </div>
  );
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
  );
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
  );
}

function activeQuantityRows(quantities: IncomingSummaryValues['quantities']) {
  return quantities.filter((row) => (row.qty ?? 0) > 0);
}

function formatLocationCell(value: string, labels?: Map<string, string>) {
  const trimmed = value.trim();
  if (!trimmed) return '—';
  return labels?.get(trimmed) ?? trimmed;
}

export function IncomingReviewSummary({
  values,
  farmerLabel,
  costPerBag,
  rateUnit = 'bag',
  commodityLabel,
  varietyLabel,
  stockFilterLabel,
  sizeLabelById,
  chamberLabelById,
  showCommodity = false,
  enableWeightTracking = false,
}: {
  values: IncomingSummaryValues;
  farmerLabel: string;
  costPerBag?: number;
  rateUnit?: RateUnit;
  commodityLabel?: string;
  varietyLabel?: string;
  stockFilterLabel?: string;
  sizeLabelById?: Map<string, string>;
  chamberLabelById?: Map<string, string>;
  showCommodity?: boolean;
  enableWeightTracking?: boolean;
}) {
  const rows = activeQuantityRows(values.quantities);
  const totals = lotTotalsFromQuantities(values.quantities);
  const totalBags = totals.bags;
  const totalWeight = totals.weight;
  const showTotalRent = typeof costPerBag === 'number';
  const totalRent = showTotalRent ? billingAmount(costPerBag, rateUnit, totals) : 0;
  const rentQuantity = billingQuantity(rateUnit, totals);
  const varietyDisplay = varietyLabel || values.variety;
  const stockFilterDisplay = stockFilterLabel || values.stockFilter;

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <SectionLabel icon={User2}>Farmer</SectionLabel>
        <SummaryCard>
          <DetailRow label="Linked account" value={farmerLabel} icon={User2} />
        </SummaryCard>
      </div>

      <div className="space-y-2">
        <SectionLabel icon={Package2}>Crop details</SectionLabel>
        <SummaryCard>
          {showCommodity && (commodityLabel || values.commodity) ? (
            <DetailRow label="Commodity" value={commodityLabel || values.commodity} />
          ) : null}
          <DetailRow label="Variety" value={varietyDisplay} />
          {stockFilterDisplay ? (
            <DetailRow label="Stock filter" value={stockFilterDisplay} />
          ) : null}
          <DetailRow label="Date" value={formatReviewDate(values.date)} icon={Calendar} />
          {values.truckNumber.trim() ? (
            <DetailRow label="Truck number" value={values.truckNumber.trim()} />
          ) : null}
        </SummaryCard>
      </div>

      <div className="space-y-2">
        <SectionLabel icon={Scale}>Bag quantities</SectionLabel>
        {rows.length > 0 ? (
          <div className="border-border/50 overflow-hidden rounded-xl border">
            <table className="w-full table-fixed caption-bottom text-sm">
              <colgroup>
                <col className="w-[34%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
                <col className="w-[24%]" />
              </colgroup>
              <thead className="border-border/40 bg-muted/30 border-b">
                <tr>
                  <th className="text-muted-foreground h-9 px-3 text-left font-medium">Size</th>
                  <th className="text-muted-foreground h-9 px-1 text-center font-medium">Qty</th>
                  <th className="text-muted-foreground h-9 px-1 text-center font-medium">Ch</th>
                  <th className="text-muted-foreground h-9 px-1 text-center font-medium">Fl</th>
                  <th className="text-muted-foreground h-9 px-1.5 text-center font-medium">Row</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => {
                  const sizeLabel = sizeLabelById?.get(row.size) ?? row.size;
                  const lotNumber = row.lotNumber.trim();
                  const weight =
                    enableWeightTracking && row.weight != null
                      ? row.weight.toLocaleString('en-IN')
                      : null;

                  return (
                    <tr
                      key={`${row.size}-${index}`}
                      className="border-border/40 border-b last:border-0"
                    >
                      <td className="px-3 py-2.5">
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate font-medium leading-tight">{sizeLabel}</p>
                          {lotNumber ? (
                            <p className="text-muted-foreground truncate text-[11px] leading-tight tracking-wide tabular-nums">
                              <span className="text-muted-foreground/70">Lot</span>{' '}
                              <span className="text-foreground/80 font-medium">{lotNumber}</span>
                            </p>
                          ) : null}
                          {weight ? (
                            <p className="text-muted-foreground truncate text-[11px] leading-tight tracking-wide tabular-nums">
                              <span className="text-muted-foreground/70">Wt</span>{' '}
                              <span className="text-foreground/80 font-medium">{weight}</span>
                            </p>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-1 py-2.5 text-center align-middle tabular-nums">
                        {(row.qty ?? 0).toLocaleString('en-IN')}
                      </td>
                      <td className="text-muted-foreground px-1 py-2.5 text-center align-middle break-words tabular-nums">
                        {formatLocationCell(row.chamber, chamberLabelById)}
                      </td>
                      <td className="text-muted-foreground px-1 py-2.5 text-center align-middle break-words tabular-nums">
                        {formatLocationCell(row.floor, chamberLabelById)}
                      </td>
                      <td className="text-muted-foreground px-1.5 py-2.5 text-center align-middle break-words whitespace-normal tabular-nums">
                        {formatLocationCell(row.row)}
                      </td>
                    </tr>
                  );
                })}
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
            label="Total bags"
            value={totalBags.toLocaleString('en-IN')}
            icon={Warehouse}
            valueClassName="font-semibold tabular-nums"
          />
          {enableWeightTracking ? (
            <DetailRow
              label="Total weight"
              value={totalWeight.toLocaleString('en-IN')}
              icon={Scale}
              valueClassName="font-semibold tabular-nums"
            />
          ) : null}
          {showTotalRent ? (
            <DetailRow
              label="Total rent"
              value={
                <>
                  <span className="block font-semibold tabular-nums">{formatInr(totalRent)}</span>
                  <span className="text-muted-foreground mt-0.5 block text-xs font-normal tabular-nums">
                    ({rentQuantity.toLocaleString('en-IN')} {rateUnit} × {formatInr(costPerBag)})
                  </span>
                </>
              }
              icon={Scale}
            />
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
  );
}

export function IncomingSummarySheet({
  open,
  onOpenChange,
  values,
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
  onBack,
  onSubmit,
  canSubmit,
  isSubmitting,
  submitLabel = 'Confirm & submit',
}: IncomingSummarySheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex flex-col gap-0 p-0 data-[side=right]:w-full data-[side=right]:max-w-full sm:data-[side=right]:max-w-md"
      >
        <SheetHeader className="border-border/40 border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg">
              <ClipboardCheck className="size-4" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <SheetTitle className="text-base leading-none font-semibold">
                Review incoming pass
              </SheetTitle>
              <SheetDescription className="text-muted-foreground text-xs leading-snug">
                Verify all fields before confirming.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {values ? (
            <IncomingReviewSummary
              values={values}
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
            <div className="border-border/50 bg-muted/20 flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 text-center">
              <Package2 className="text-muted-foreground/40 size-7" />
              <p className="text-sm font-medium">No summary available</p>
              <p className="text-muted-foreground text-xs">
                Complete the form and open review again.
              </p>
            </div>
          )}
        </div>

        <SheetFooter className="border-border/40 flex-row gap-2.5 border-t px-5 py-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground gap-1.5"
            onClick={onBack}
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Button>
          <Button
            type="button"
            size="sm"
            className="flex-1 gap-1.5"
            disabled={!canSubmit || isSubmitting}
            onClick={onSubmit}
          >
            {isSubmitting ? (
              'Submitting…'
            ) : (
              <>
                <CheckCircle2 className="size-3.5" />
                {submitLabel}
              </>
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
