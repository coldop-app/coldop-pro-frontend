import { Loader2Icon } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { StockMetric } from '@/features/people/types'
import type { StockSummaryBreakdownLine } from '@/features/people/utils/build-stock-summary-cell-breakdown'
import { cn } from '@/lib/utils'
import {
  getCellClassName,
  getHeadClassName,
  stockSummaryAccentTextClass,
  TABLE_GRID_CLASS,
} from '@/features/people/components/farmer-stock-summary-table-styles'

const bagCountFormatter = new Intl.NumberFormat('en-IN')

type FarmerStockSummaryCellBreakdownDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  variety: string
  size: string
  total: number
  lines: StockSummaryBreakdownLine[]
  metric: StockMetric
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string | null
}

export function FarmerStockSummaryCellBreakdownDialog({
  open,
  onOpenChange,
  variety,
  size,
  total,
  lines,
  metric,
  isLoading = false,
  isError = false,
  errorMessage = null,
}: FarmerStockSummaryCellBreakdownDialogProps) {
  const accentTextClass = stockSummaryAccentTextClass(metric)
  const isOutgoing = metric === 'outgoing'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(85vh,40rem)] flex-col gap-4 sm:max-w-3xl">
        <DialogHeader className="gap-1 text-left">
          <DialogTitle className="font-heading text-base leading-snug font-semibold">
            <span className="text-foreground">Variety: {variety}</span>
            <span className="text-muted-foreground"> · </span>
            <span className="text-foreground">Size: {size}</span>
            <span className="text-muted-foreground"> · </span>
            <span className={cn('tabular-nums', accentTextClass)}>
              Total: {bagCountFormatter.format(total)}
            </span>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div
            className="text-muted-foreground flex min-h-32 items-center justify-center gap-2 text-sm"
            aria-busy="true"
            aria-label="Loading lots"
          >
            <Loader2Icon className="size-4 animate-spin" />
            Loading lots…
          </div>
        ) : isError ? (
          <div className="border-border text-destructive flex min-h-32 items-center justify-center rounded-lg border px-4 text-center text-sm">
            {errorMessage ?? 'Could not load lot breakdown.'}
          </div>
        ) : lines.length === 0 ? (
          <div className="border-border text-muted-foreground flex min-h-32 items-center justify-center rounded-lg border px-4 text-sm">
            No lots found for this cell.
          </div>
        ) : (
          <div className="border-border min-h-0 overflow-hidden rounded-lg border">
            <div className="max-h-[min(60vh,24rem)] overflow-auto **:data-[slot=table-container]:overflow-visible">
              <Table className={TABLE_GRID_CLASS}>
                <TableHeader className="bg-secondary sticky top-0 z-10 [&_tr]:border-0 [&_tr]:hover:bg-transparent">
                  <TableRow className="border-0">
                    <TableHead className={getHeadClassName(undefined, false)}>
                      Size
                    </TableHead>
                    <TableHead className={getHeadClassName(undefined, false)}>
                      Location
                    </TableHead>
                    <TableHead className={getHeadClassName(undefined, false)}>
                      Lot No
                    </TableHead>
                    <TableHead
                      className={getHeadClassName(
                        { numeric: true, align: 'right' },
                        false,
                      )}
                    >
                      Quantity
                    </TableHead>
                    {isOutgoing ? (
                      <>
                        <TableHead
                          className={getHeadClassName(
                            { numeric: true, align: 'right' },
                            false,
                          )}
                        >
                          Reference
                        </TableHead>
                        <TableHead
                          className={getHeadClassName(
                            { numeric: true, align: 'right' },
                            false,
                          )}
                        >
                          Gate pass no.
                        </TableHead>
                        <TableHead
                          className={getHeadClassName(undefined, false)}
                        >
                          Manual gate pass no.
                        </TableHead>
                      </>
                    ) : (
                      <>
                        <TableHead
                          className={getHeadClassName(
                            { numeric: true, align: 'right' },
                            false,
                          )}
                        >
                          Gate pass no.
                        </TableHead>
                        <TableHead
                          className={getHeadClassName(undefined, false)}
                        >
                          Manual parchi
                        </TableHead>
                      </>
                    )}
                  </TableRow>
                </TableHeader>

                <TableBody className="[&_tr:last-child]:border-0">
                  {lines.map((line, index) => (
                    <TableRow
                      key={`${line.gatePassNumber}-${line.location}-${line.lotNumber ?? 'none'}-${index}`}
                      className="even:bg-muted/20 border-0"
                    >
                      <TableCell className={getCellClassName(undefined)}>
                        {line.size}
                      </TableCell>
                      <TableCell
                        className={cn(
                          getCellClassName(undefined),
                          'font-mono text-xs tabular-nums',
                        )}
                      >
                        {line.location}
                      </TableCell>
                      <TableCell
                        className={cn(
                          getCellClassName(undefined),
                          'font-mono tabular-nums',
                        )}
                      >
                        {line.lotNumber?.trim() || '—'}
                      </TableCell>
                      <TableCell
                        className={getCellClassName({
                          numeric: true,
                          align: 'right',
                        })}
                      >
                        {bagCountFormatter.format(line.quantity)}
                      </TableCell>
                      {isOutgoing ? (
                        <>
                          <TableCell
                            className={cn(
                              getCellClassName({
                                numeric: true,
                                align: 'right',
                              }),
                              'font-mono tabular-nums',
                            )}
                          >
                            {line.referenceGatePassNumber ?? '—'}
                          </TableCell>
                          <TableCell
                            className={cn(
                              getCellClassName({
                                numeric: true,
                                align: 'right',
                              }),
                              'font-mono tabular-nums',
                            )}
                          >
                            {line.gatePassNumber}
                          </TableCell>
                          <TableCell
                            className={cn(
                              getCellClassName(undefined),
                              'font-mono tabular-nums',
                            )}
                          >
                            {line.manualParchiNumber ?? '—'}
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell
                            className={cn(
                              getCellClassName({
                                numeric: true,
                                align: 'right',
                              }),
                              'font-mono tabular-nums',
                            )}
                          >
                            {line.gatePassNumber}
                          </TableCell>
                          <TableCell
                            className={cn(
                              getCellClassName(undefined),
                              'font-mono tabular-nums',
                            )}
                          >
                            {line.manualParchiNumber ?? '—'}
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
