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
  ChevronDown,
  ChevronUp,
  FileText,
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

export function IncomingGatePassCard() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Card className="card-hover border-border/60 overflow-hidden">
      <CardHeader className="border-border/40 bg-muted/10 flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <span className="bg-primary h-2 w-2 rounded-full" />
              IGP <span className="text-primary font-mono tabular-nums">#111</span>
            </CardTitle>
            <Badge
              variant="outline"
              className="bg-background font-mono text-xs uppercase tabular-nums"
            >
              Manual: 78
            </Badge>
          </div>
          <CardDescription className="text-xs">19 Nov 2026, 03:06 pm</CardDescription>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Badge variant="outline" className="bg-background max-w-36 truncate text-xs" title="OWNED">
            OWNED
          </Badge>
          <Badge variant="outline" className="bg-background text-xs" title="K. Jyoti">
            K. Jyoti
          </Badge>
          <Badge variant="outline" className="bg-background text-xs" title="OPEN">
            OPEN
          </Badge>
          <Badge variant="outline" className="bg-background text-xs tabular-nums">
            100 Bags
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-6">
          <SummaryField label="Farmer" value="Rishi" icon={User} />
          <SummaryField label="Account" value="#3" valueClassName="font-mono tabular-nums" />
          <SummaryField label="Variety" value="K. Jyoti" icon={Package} />
          <SummaryField label="Lot No" value="78/100" valueClassName="font-mono tabular-nums" />
          <SummaryField
            label="Truck No"
            value="—"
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
                    <InfoBlock label="Name" value="Rishi" />
                    <InfoBlock label="Mobile" value="9872355883" />
                    <div className="col-span-2">
                      <InfoBlock label="Address" value="New grain market" />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-foreground mb-3 flex items-center gap-2 text-sm font-semibold">
                    <FileText className="text-primary h-4 w-4" />
                    Remarks
                  </h4>
                  <div className="border-border/50 bg-muted/20 rounded-xl border p-4">
                    <p className="text-muted-foreground text-sm italic">—</p>
                  </div>
                </div>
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
                          <th className="text-muted-foreground h-10 px-3 text-left text-xs font-medium">
                            Lot No
                          </th>
                          <th className="text-muted-foreground h-10 px-3 text-right text-xs font-medium">
                            Initial qty
                          </th>
                          <th className="text-muted-foreground h-10 px-3 text-right text-xs font-medium">
                            Current qty
                          </th>
                          <th className="text-muted-foreground h-10 px-3 text-left text-xs font-medium">
                            Location
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-border/40 border-b last:border-0">
                          <td className="text-foreground px-3 py-2.5 font-medium">Number-12</td>
                          <td className="text-foreground px-3 py-2.5 font-mono font-medium tabular-nums">
                            78/100
                          </td>
                          <td className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                            100
                          </td>
                          <td className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                            100
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            <ol className="min-w-48" aria-label="Location">
                              <li className="relative flex gap-2">
                                <div className="flex w-3.5 shrink-0 flex-col items-center pt-0.5" aria-hidden>
                                  <MapPin className="text-primary size-3.5 shrink-0" />
                                </div>
                                <p className="text-foreground inline-flex flex-wrap items-center gap-1.5 text-xs leading-snug font-semibold sm:text-sm">
                                  <span title="Chamber 3 / Floor 2 / Row 4">
                                    Chamber 3 / Floor 2 / Row 4
                                  </span>
                                </p>
                              </li>
                            </ol>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="border-border/50 bg-muted/20 rounded-xl border p-4">
                  <InfoBlock label="Created by" value="Dhairya" />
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
          <Button
            variant="outline"
            size="icon-sm"
            className="bg-background"
            aria-label="Print QR code"
          >
            <QrCode />
          </Button>
          <Button
            nativeButton={false}
            variant="outline"
            size="sm"
            className="bg-background h-8 px-2 sm:px-3"
            aria-label="Edit"
            render={<Link to="/incoming/edit" />}
          >
            <Pencil className="h-3.5 w-3.5 sm:mr-2" />
            <span className="hidden sm:inline">Edit</span>
          </Button>
          <Button variant="secondary" size="sm" className="h-8 px-2 sm:px-3" aria-label="Print">
            <Printer className="h-3.5 w-3.5 sm:mr-2" />
            <span className="hidden sm:inline">Print</span>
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
