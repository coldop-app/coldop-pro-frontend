import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Ban,
  Calendar,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Printer,
  QrCode,
  Truck,
  User,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { formatInr } from '@/features/finances/shared/format-currency';
import { usePrintIncomingGatePassPdf } from '@/features/incoming/hooks/use-print-incoming-gate-pass-pdf';
import { usePrintIncomingGatePassQrPdf } from '@/features/incoming/hooks/use-print-incoming-gate-pass-qr-pdf';
import type { IncomingGatePassSummary } from '@/features/incoming/types';
import { TransferGatePassBadge } from '@/components/transfer-gate-pass-badge';
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile';
import { useSessionStore } from '@/stores/session-store';

const EMPTY = '—';

function formatQty(value: number) {
  return value.toLocaleString('en-IN');
}

function formatWeight(value: number | null) {
  return value == null ? null : `${value.toLocaleString('en-IN', { maximumFractionDigits: 3 })} kg`;
}

/** Date-only Asia/Kolkata en-IN for gate pass `entryDate` (`YYYY-MM-DD`). */
function formatEntryDate(entryDate: string) {
  const parsed = new Date(`${entryDate}T00:00:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return entryDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed);
}

function formatVoidedAt(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

interface InfoBlockProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  valueClassName?: string;
}

const InfoBlock = ({ label, value, icon: Icon, valueClassName }: InfoBlockProps) => (
  <div className="space-y-1.5">
    <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase">
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
    </span>
    <p className={cn('text-foreground text-sm font-semibold', valueClassName)}>{value}</p>
  </div>
);

interface SummaryFieldProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  valueClassName?: string;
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
);

type IncomingGatePassCardProps = {
  gatePass: IncomingGatePassSummary;
  /** Opens the void flow for this gate pass. Hidden when omitted or already voided. */
  onVoid?: (gatePass: IncomingGatePassSummary) => void;
};

export function IncomingGatePassCard({ gatePass, onVoid }: IncomingGatePassCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { printGatePass, isPrinting } = usePrintIncomingGatePassPdf();
  const { printGatePassQr, isPrintingQr } = usePrintIncomingGatePassQrPdf();
  const organizationId = useSessionStore((state) => state.activeOrganizationId);
  const profileQuery = useFacilityProfile(organizationId);
  const financesEnabled =
    profileQuery.data?.enabledFeatures.includes('FINANCES') ?? false;

  const isVoided = gatePass.status === 'voided';
  const lotNumbers = [
    ...new Set(gatePass.lots.map((lot) => lot.lotNumber?.trim()).filter((value): value is string => !!value)),
  ];
  const lotNumberLabel = lotNumbers.length > 0 ? lotNumbers.join(', ') : EMPTY;
  const totalWeightLabel = formatWeight(gatePass.totalWeight);
  const hasWeight = gatePass.lots.some((lot) => lot.initialWeight != null);
  const hasLotNumbers = lotNumbers.length > 0;
  const voidedOn = formatVoidedAt(gatePass.voidedAt);
  const showCharges =
    financesEnabled && (gatePass.rentAmount > 0 || gatePass.labourAmount > 0);

  return (
    <Card className={cn('card-hover border-border/60 overflow-hidden', isVoided && 'opacity-80')}>
      <CardHeader className="border-border/40 bg-muted/10 flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <span
                className={cn('h-2 w-2 rounded-full', isVoided ? 'bg-destructive' : 'bg-primary')}
              />
              IGP{' '}
              <span
                className={cn(
                  'font-mono tabular-nums',
                  isVoided ? 'text-muted-foreground line-through' : 'text-primary',
                )}
              >
                #{gatePass.gatePassNumber.toLocaleString('en-IN')}
              </span>
            </CardTitle>
            {gatePass.manualParchiNumber ? (
              <Badge
                variant="outline"
                className="bg-background max-w-40 truncate font-mono text-xs uppercase tabular-nums"
                title={gatePass.manualParchiNumber}
              >
                Parchi: {gatePass.manualParchiNumber}
              </Badge>
            ) : null}
            {isVoided ? <Badge variant="destructive">Voided</Badge> : null}
          </div>
          <CardDescription className="text-xs">System {gatePass.displayDate}</CardDescription>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {gatePass.stockFilterLabel ? (
            <Badge
              variant="outline"
              className="bg-background max-w-36 truncate text-xs"
              title={gatePass.stockFilterLabel}
            >
              {gatePass.stockFilterLabel}
            </Badge>
          ) : null}
          {gatePass.varietyLabel ? (
            <Badge
              variant="outline"
              className="bg-background max-w-36 truncate text-xs"
              title={gatePass.varietyLabel}
            >
              {gatePass.varietyLabel}
            </Badge>
          ) : null}
          {gatePass.isStockTransfer ? (
            <TransferGatePassBadge
              bagCount={gatePass.totalBags}
              typeLabel="Incoming-transfer"
              tone="incoming"
            />
          ) : (
            <Badge variant="outline" className="bg-background text-xs tabular-nums">
              {formatQty(gatePass.totalBags)} {gatePass.totalBags === 1 ? 'Bag' : 'Bags'}
            </Badge>
          )}
          {totalWeightLabel ? (
            <Badge variant="outline" className="bg-background text-xs tabular-nums">
              {totalWeightLabel}
            </Badge>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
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
          <SummaryField label="Variety" value={gatePass.varietyLabel ?? EMPTY} icon={Package} />
          <SummaryField label="Lot No" value={lotNumberLabel} valueClassName="font-mono tabular-nums" />
          <SummaryField
            label="Truck No"
            value={gatePass.truckNumber?.trim() || EMPTY}
            icon={Truck}
            valueClassName="font-mono uppercase tabular-nums"
          />
        </div>

        {isExpanded && (
          <div className="animate-in fade-in slide-in-from-top-4 mt-6 duration-300">
            <Separator className="mb-6" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="space-y-6">
                <div>
                  <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                    <User className="text-primary h-4 w-4" />
                    Farmer information
                  </h4>
                  <div className="border-border/50 bg-muted/20 grid grid-cols-2 gap-4 rounded-xl border p-4">
                    <InfoBlock label="Name" value={gatePass.farmerName} />
                    <InfoBlock label="Mobile" value={gatePass.farmerPhone ?? EMPTY} />
                    <div className="col-span-2">
                      <InfoBlock label="Address" value={gatePass.farmerAddress || EMPTY} />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                    <FileText className="text-primary h-4 w-4" />
                    Remarks
                  </h4>
                  <div className="border-border/50 bg-muted/20 rounded-xl border p-4">
                    <p
                      className={cn(
                        'text-sm whitespace-pre-wrap',
                        gatePass.remarks ? 'text-foreground' : 'text-muted-foreground italic',
                      )}
                    >
                      {gatePass.remarks || EMPTY}
                    </p>
                  </div>
                </div>

                {isVoided ? (
                  <div className="border-destructive/30 bg-destructive/5 rounded-xl border p-4">
                    <InfoBlock
                      label={voidedOn ? `Voided on ${voidedOn}` : 'Voided'}
                      value={gatePass.voidedReason || 'No reason given'}
                    />
                  </div>
                ) : null}
              </div>

              <div className="space-y-6">
                <div>
                  <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Warehouse className="text-primary h-4 w-4" />
                    Bag quantities & location
                  </h4>
                  <div className="border-border/50 overflow-x-auto rounded-xl border">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="border-border/50 bg-muted/50 border-b">
                        <tr>
                          <th className="text-muted-foreground h-10 px-3 text-left text-xs font-medium">
                            Size
                          </th>
                          {hasLotNumbers ? (
                            <th className="text-muted-foreground h-10 px-3 text-left text-xs font-medium">
                              Lot No
                            </th>
                          ) : null}
                          <th className="text-muted-foreground h-10 px-3 text-right text-xs font-medium">
                            Initial qty
                          </th>
                          <th className="text-muted-foreground h-10 px-3 text-right text-xs font-medium">
                            Current qty
                          </th>
                          {hasWeight ? (
                            <th className="text-muted-foreground h-10 px-3 text-right text-xs font-medium">
                              Weight
                            </th>
                          ) : null}
                          <th className="text-muted-foreground h-10 px-3 text-left text-xs font-medium">
                            Location
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {gatePass.lots.map((lot) => (
                          <tr key={lot.id} className="border-border/40 border-b last:border-0">
                            <td className="text-foreground px-3 py-2.5 font-medium">{lot.sizeLabel}</td>
                            {hasLotNumbers ? (
                              <td className="text-foreground px-3 py-2.5 font-mono font-medium tabular-nums">
                                {lot.lotNumber ?? EMPTY}
                              </td>
                            ) : null}
                            <td className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                              {formatQty(lot.initialQuantity)}
                            </td>
                            <td className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                              {formatQty(lot.currentQuantity)}
                            </td>
                            {hasWeight ? (
                              <td className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                                {formatWeight(lot.initialWeight) ?? EMPTY}
                              </td>
                            ) : null}
                            <td className="px-3 py-2.5 align-top">
                              <ol className="min-w-48" aria-label="Location">
                                <li className="relative flex gap-2">
                                  <div
                                    className="flex w-3.5 shrink-0 flex-col items-center pt-0.5"
                                    aria-hidden
                                  >
                                    <MapPin className="text-primary size-3.5 shrink-0" />
                                  </div>
                                  <p className="text-foreground inline-flex flex-wrap items-center gap-1.5 text-xs leading-snug font-semibold sm:text-sm">
                                    <span title={lot.locationLabel}>{lot.locationLabel}</span>
                                  </p>
                                </li>
                              </ol>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {showCharges ? (
                  <div className="border-border/50 bg-muted/20 grid grid-cols-3 gap-4 rounded-xl border p-4">
                    <InfoBlock label="Rent" value={formatInr(gatePass.rentAmount)} valueClassName="tabular-nums" />
                    <InfoBlock
                      label="Labour"
                      value={formatInr(gatePass.labourAmount)}
                      valueClassName="tabular-nums"
                    />
                    <InfoBlock
                      label="Recovered"
                      value={formatInr(gatePass.labourRecoveredAmount)}
                      valueClassName="tabular-nums"
                    />
                  </div>
                ) : null}

                <div className="border-border/50 bg-muted/20 rounded-xl border p-4">
                  <InfoBlock label="Created by" value={gatePass.createdByName} />
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="border-border/40 bg-muted/10 flex items-center justify-between gap-2 border-t px-3 py-3 sm:px-4">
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
            aria-label="Print QR code"
            disabled={isPrintingQr}
            onClick={() => void printGatePassQr(gatePass)}
          >
            {isPrintingQr ? <Loader2 className="animate-spin" /> : <QrCode />}
          </Button>
          {!gatePass.isStockTransfer ? (
            <Button
              nativeButton={false}
              variant="outline"
              size="sm"
              className="bg-background h-8 px-2 sm:px-3"
              aria-label="Edit"
              disabled={isVoided}
              render={
                <Link to="/incoming/edit" search={{ gatePassId: gatePass.id }} />
              }
            >
              <Pencil className="h-3.5 w-3.5 sm:mr-2" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            className="h-8 px-2 sm:px-3"
            aria-label="Print"
            disabled={isPrinting}
            onClick={() => void printGatePass(gatePass)}
          >
            {isPrinting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin sm:mr-2" />
            ) : (
              <Printer className="h-3.5 w-3.5 sm:mr-2" />
            )}
            <span className="hidden sm:inline">{isPrinting ? 'Preparing…' : 'Print'}</span>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

export function IncomingGatePassCardSkeleton() {
  return (
    <Card className="border-border/60 overflow-hidden">
      <CardHeader className="border-border/40 bg-muted/10 flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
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
        <div className="flex gap-1.5 sm:gap-2">
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-8 rounded-md sm:h-8 sm:w-16" />
          <Skeleton className="size-8 rounded-md sm:h-8 sm:w-16" />
        </div>
      </CardFooter>
    </Card>
  );
}
