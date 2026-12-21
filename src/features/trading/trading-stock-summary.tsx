import { useMemo, useState } from 'react'
import { BoxesIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  getCellClassName,
  getFooterClassName,
  getHeadClassName,
  TABLE_GRID_CLASS,
} from '@/features/people/components/farmer-stock-summary-table-styles'
import {
  matrixFooterBySize,
  matrixGrandTotal,
  type TradeStockMatrix,
  type TradeStockMetric,
} from '@/features/trading/ledger-profile-summary.ts'
import { cn } from '@/lib/utils'

const bagFormatter = new Intl.NumberFormat('en-IN')

function formatQuantity(value: number) {
  return bagFormatter.format(value)
}

function metricAccent(metric: TradeStockMetric) {
  return metric === 'yetToReceive' || metric === 'yetToDispatch'
    ? 'destructive'
    : 'primary'
}

function metricTabClassName(metric: TradeStockMetric) {
  const destructive = metricAccent(metric) === 'destructive'
  return cn(
    'relative flex-none shrink-0 rounded-none border-0 bg-transparent px-3 py-2.5 text-sm font-medium shadow-none',
    'text-muted-foreground transition-colors hover:text-foreground',
    destructive
      ? 'data-active:bg-transparent data-active:text-destructive data-active:font-semibold'
      : 'data-active:bg-transparent data-active:text-primary data-active:font-semibold',
    destructive
      ? 'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-destructive after:opacity-0 after:transition-opacity data-active:after:opacity-100'
      : 'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-active:after:opacity-100',
    destructive
      ? '[&_[data-count]]:text-muted-foreground data-active:[&_[data-count]]:font-medium data-active:[&_[data-count]]:text-destructive/80'
      : '[&_[data-count]]:text-muted-foreground data-active:[&_[data-count]]:font-medium data-active:[&_[data-count]]:text-primary/80',
    'focus-visible:ring-0 focus-visible:outline-none',
  )
}

export function TradingStockSummary({
  title,
  description,
  metrics,
  matrices,
  pending,
  errorMessage,
  onRetry,
}: {
  title: string
  description: string
  metrics: Array<{ key: TradeStockMetric; label: string }>
  matrices: Partial<Record<TradeStockMetric, TradeStockMatrix>>
  pending: boolean
  errorMessage: string | null
  onRetry: () => void
}) {
  const [metric, setMetric] = useState<TradeStockMetric>(metrics[0]?.key ?? 'purchased')
  const activeMetric = metrics.some((item) => item.key === metric)
    ? metric
    : (metrics[0]?.key ?? 'purchased')
  const matrix = matrices[activeMetric]
  const footerBySize = useMemo(
    () => (matrix ? matrixFooterBySize(matrix) : new Map<string, number>()),
    [matrix],
  )
  const grandTotal = matrix ? matrixGrandTotal(matrix) : 0
  const accent =
    metricAccent(activeMetric) === 'destructive' ? 'text-destructive' : 'text-primary'
  const accentBg =
    metricAccent(activeMetric) === 'destructive' ? 'bg-destructive/5' : 'bg-primary/5'

  return (
    <section className="flex w-full min-w-0 flex-col gap-3">
      <div>
        <h2 className="font-heading text-foreground text-base font-semibold">{title}</h2>
        <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>
      </div>

      <div className="border-border bg-card text-card-foreground overflow-hidden rounded-xl border shadow-sm">
        {pending ? (
          <div className="space-y-3 p-3 sm:p-4" aria-busy="true" aria-label="Loading stock">
            <div className="flex gap-2">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-9 w-28" />
            </div>
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : errorMessage ? (
          <div className="p-3 sm:p-4">
            <Empty className="bg-muted/10 rounded-lg border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BoxesIcon />
                </EmptyMedia>
                <EmptyTitle>Could not load stock summary</EmptyTitle>
                <EmptyDescription>{errorMessage}</EmptyDescription>
              </EmptyHeader>
              <Button variant="outline" onClick={onRetry}>
                Try again
              </Button>
            </Empty>
          </div>
        ) : (
          <>
            <div className="bg-muted/20 px-3 py-2 sm:px-4 sm:py-3">
              <Tabs
                value={activeMetric}
                onValueChange={(value) => setMetric(value as TradeStockMetric)}
                className="min-w-0"
              >
                <div className="-mx-3 overflow-x-auto px-3 sm:-mx-4 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <TabsList
                    variant="line"
                    aria-label={`${title} quantity view`}
                    className="inline-flex h-auto min-h-10 w-max min-w-full justify-start gap-0 border-0 bg-transparent p-0"
                  >
                    {metrics.map((item) => {
                      const total = matrices[item.key]
                        ? matrixGrandTotal(matrices[item.key]!)
                        : 0
                      return (
                        <TabsTrigger
                          key={item.key}
                          value={item.key}
                          className={metricTabClassName(item.key)}
                        >
                          <span className="inline-flex items-baseline gap-1.5">
                            <span>{item.label}</span>
                            <span
                              data-count
                              className="text-xs font-normal tabular-nums"
                            >
                              ({formatQuantity(total)})
                            </span>
                          </span>
                        </TabsTrigger>
                      )
                    })}
                  </TabsList>
                </div>
              </Tabs>
            </div>

            <div className="border-border border-t p-3 sm:p-4">
              {!matrix || matrix.sizes.length === 0 || grandTotal === 0 ? (
                <Empty className="bg-muted/10 rounded-lg border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <BoxesIcon />
                    </EmptyMedia>
                    <EmptyTitle>No bags on record</EmptyTitle>
                    <EmptyDescription>
                      Posted documents and stock for this party fill the matrix by
                      variety and size.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="border-border min-w-0 overflow-hidden rounded-lg border">
                  <div className="max-h-[min(70vh,42rem)] overflow-auto **:data-[slot=table-container]:overflow-visible">
                    <Table className={TABLE_GRID_CLASS}>
                      <TableHeader className="sticky top-0 z-10 [&_tr]:border-0 [&_tr]:hover:bg-transparent">
                        <TableRow className="border-0">
                          <TableHead className={getHeadClassName({ sticky: true }, false)}>
                            Varieties
                          </TableHead>
                          {matrix.sizes.map((size) => (
                            <TableHead
                              key={size}
                              className={getHeadClassName(
                                { numeric: true, align: 'right' },
                                false,
                              )}
                            >
                              {size}
                            </TableHead>
                          ))}
                          <TableHead
                            className={getHeadClassName(
                              { numeric: true, align: 'right' },
                              false,
                            )}
                          >
                            Total
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="[&_tr:last-child]:border-0">
                        {matrix.varieties.map((variety) => (
                          <TableRow
                            key={variety}
                            className="even:bg-muted/20 hover:bg-muted/40 border-0"
                          >
                            <TableCell
                              className={getCellClassName({ sticky: true })}
                              title={variety}
                            >
                              <span className="block max-w-40 truncate font-medium sm:max-w-none">
                                {variety}
                              </span>
                            </TableCell>
                            {matrix.sizes.map((size) => {
                              const value = matrix.quantities[variety]?.[size] ?? 0
                              return (
                                <TableCell
                                  key={`${variety}-${size}`}
                                  className={cn(
                                    getCellClassName({
                                      numeric: true,
                                      align: 'right',
                                    }),
                                    value === 0 && 'text-muted-foreground font-normal',
                                  )}
                                >
                                  {formatQuantity(value)}
                                </TableCell>
                              )
                            })}
                            <TableCell
                              className={cn(
                                getCellClassName({ numeric: true, align: 'right' }),
                                accent,
                              )}
                            >
                              {formatQuantity(matrix.totals[variety] ?? 0)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter className="bg-muted/30 [&_tr]:border-0">
                        <TableRow className="border-0 hover:bg-transparent">
                          <TableCell className={getFooterClassName({ sticky: true })}>
                            Bag Total
                          </TableCell>
                          {matrix.sizes.map((size) => (
                            <TableCell
                              key={`footer-${size}`}
                              className={getFooterClassName({
                                numeric: true,
                                align: 'right',
                              })}
                            >
                              {formatQuantity(footerBySize.get(size) ?? 0)}
                            </TableCell>
                          ))}
                          <TableCell
                            className={cn(
                              getFooterClassName({ numeric: true, align: 'right' }),
                              accentBg,
                              accent,
                            )}
                          >
                            {formatQuantity(grandTotal)}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
