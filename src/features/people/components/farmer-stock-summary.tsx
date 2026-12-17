import { useMemo, useState, type CSSProperties } from 'react'
import { BoxesIcon } from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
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
  getCommodityById,
  getDefaultCommodityId,
} from '@/features/incoming/utils/incoming-preferences'
import { useFarmerStockSummary } from '@/features/people/hooks/use-farmer'
import type {
  FarmerStockSummary as FarmerStockSummaryData,
  StockMetric,
  StockSummaryCell,
} from '@/features/people/types'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { ApiError } from '@/lib/api/client'
import { indicatorSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

const ALL_FILTER_KEY = 'all'
const VARIETY_COL_WIDTH = '9.5rem'
const bagFormatter = new Intl.NumberFormat('en-IN')

const METRIC_TABS = [
  { key: 'current' as const, label: 'Current' },
  { key: 'initial' as const, label: 'Initial' },
  { key: 'outgoing' as const, label: 'Outgoing' },
]

type PivotRow = {
  varietyKey: string
  varietyLabel: string
  quantitiesBySizeId: Map<string, number>
  total: number
}

function formatQuantity(value: number): string {
  return bagFormatter.format(value)
}

function cellMetric(cell: StockSummaryCell, metric: StockMetric): number {
  return cell[metric]
}

function filterCells(
  cells: StockSummaryCell[],
  filterKey: string,
): StockSummaryCell[] {
  if (filterKey === ALL_FILTER_KEY) return cells
  return cells.filter((cell) => cell.stockFilterOptionId === filterKey)
}

function buildPivotRows(
  summary: FarmerStockSummaryData,
  filterKey: string,
  metric: StockMetric,
): PivotRow[] {
  const cells = filterCells(summary.cells, filterKey)
  const byVariety = new Map<string, Map<string, number>>()

  for (const cell of cells) {
    const varietyKey = cell.varietyId ?? 'null'
    const sizeMap = byVariety.get(varietyKey) ?? new Map<string, number>()
    sizeMap.set(
      cell.commoditySizeId,
      (sizeMap.get(cell.commoditySizeId) ?? 0) + cellMetric(cell, metric),
    )
    byVariety.set(varietyKey, sizeMap)
  }

  return summary.varieties.map((variety) => {
    const varietyKey = variety.id ?? 'null'
    const sizeMap = byVariety.get(varietyKey) ?? new Map<string, number>()
    const quantitiesBySizeId = new Map<string, number>()
    let total = 0
    for (const size of summary.sizes) {
      const qty = sizeMap.get(size.id) ?? 0
      quantitiesBySizeId.set(size.id, qty)
      total += qty
    }
    return {
      varietyKey,
      varietyLabel: variety.label,
      quantitiesBySizeId,
      total,
    }
  })
}

function metricTotals(
  summary: FarmerStockSummaryData,
  filterKey: string,
): Record<StockMetric, number> {
  const cells = filterCells(summary.cells, filterKey)
  return {
    current: cells.reduce((sum, cell) => sum + cell.current, 0),
    initial: cells.reduce((sum, cell) => sum + cell.initial, 0),
    outgoing: cells.reduce((sum, cell) => sum + cell.outgoing, 0),
  }
}

function footerBySize(
  rows: PivotRow[],
  sizeIds: string[],
): { bySize: Map<string, number>; grand: number } {
  const bySize = new Map<string, number>()
  let grand = 0
  for (const sizeId of sizeIds) {
    let sum = 0
    for (const row of rows) {
      sum += row.quantitiesBySizeId.get(sizeId) ?? 0
    }
    bySize.set(sizeId, sum)
    grand += sum
  }
  return { bySize, grand }
}

const stickyVarietyStyle: CSSProperties = {
  width: VARIETY_COL_WIDTH,
  minWidth: VARIETY_COL_WIDTH,
  maxWidth: VARIETY_COL_WIDTH,
  ['--sticky-left' as string]: '0',
}

function QuantityCell({ value }: { value: number }) {
  return (
    <TableCell
      className={cn(
        'px-3 py-2.5 text-right tabular-nums',
        value === 0 ? 'text-muted-foreground/60' : 'text-foreground',
      )}
    >
      {formatQuantity(value)}
    </TableCell>
  )
}

function StockSummarySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading stock">
      <div className="flex gap-2">
        <Skeleton className="h-9 w-16 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
        <Skeleton className="h-9 w-20 rounded-full" />
      </div>
      <div className="flex gap-4">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  )
}

export function FarmerStockSummary({
  organizationId,
  farmerAccountId,
}: {
  organizationId: string
  farmerAccountId: string
}) {
  const commoditiesQuery = useCommodities(organizationId)
  const commodities = commoditiesQuery.data ?? []
  const defaultCommodityId =
    getDefaultCommodityId(commodities) || commodities[0]?.id || null
  const selectedCommodity =
    getCommodityById(commodities, defaultCommodityId ?? '') ?? commodities[0]

  const summaryQuery = useFarmerStockSummary(
    organizationId,
    farmerAccountId,
    defaultCommodityId,
  )

  const [filterKey, setFilterKey] = useState(ALL_FILTER_KEY)
  const [metric, setMetric] = useState<StockMetric>('current')

  const summary = summaryQuery.data
  const filterTabs = useMemo(() => {
    if (!summary?.stockFilterEnabled || summary.stockFilters.length === 0) {
      return [{ key: ALL_FILTER_KEY, label: 'All' }]
    }
    return [
      { key: ALL_FILTER_KEY, label: 'All' },
      ...summary.stockFilters.map((option) => ({
        key: option.id,
        label: option.label,
      })),
    ]
  }, [summary])

  const activeFilterKey = filterTabs.some((tab) => tab.key === filterKey)
    ? filterKey
    : ALL_FILTER_KEY

  const pivotRows = useMemo(
    () => (summary ? buildPivotRows(summary, activeFilterKey, metric) : []),
    [activeFilterKey, metric, summary],
  )

  const totals = useMemo(
    () =>
      summary
        ? metricTotals(summary, activeFilterKey)
        : { current: 0, initial: 0, outgoing: 0 },
    [activeFilterKey, summary],
  )

  const footer = useMemo(
    () =>
      summary
        ? footerBySize(
            pivotRows,
            summary.sizes.map((size) => size.id),
          )
        : { bySize: new Map<string, number>(), grand: 0 },
    [pivotRows, summary],
  )

  const hasStock = footer.grand > 0 || totals.initial > 0

  const isPending =
    commoditiesQuery.isPending ||
    (Boolean(defaultCommodityId) &&
      summaryQuery.isPending &&
      !summaryQuery.isPlaceholderData)

  const errorMessage =
    summaryQuery.error instanceof ApiError && summaryQuery.error.message
      ? summaryQuery.error.message
      : summaryQuery.error
        ? 'Could not load stock summary'
        : commoditiesQuery.error
          ? 'Could not load commodities'
          : null

  const showFilterTabs =
    Boolean(summary?.stockFilterEnabled) &&
    (summary?.stockFilters.length ?? 0) > 0

  return (
    <MotionConfig reducedMotion="user">
      <Card className="border-border/60 gap-0 overflow-hidden py-0 shadow-sm">
        <CardHeader className="border-border/50 gap-1.5 border-b px-5 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-5 [.border-b]:pb-5">
          <CardTitle className="tracking-tight">Stock Summary</CardTitle>
          <CardDescription className="text-pretty">
            Bags by variety and size — current on floor, received, or issued.
          </CardDescription>
          {selectedCommodity ? (
            <CardAction>
              <Badge variant="secondary" className="font-normal">
                {selectedCommodity.name}
              </Badge>
            </CardAction>
          ) : null}
        </CardHeader>

        <CardContent className="flex flex-col gap-5 px-5 pt-5 pb-5 sm:gap-6 sm:px-6 sm:pt-5 sm:pb-6">
          {isPending ? (
            <StockSummarySkeleton />
          ) : errorMessage ? (
            <p role="alert" className="text-destructive text-sm">
              {errorMessage}
            </p>
          ) : !summary || !defaultCommodityId ? (
            <Empty className="border-border/60 border py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BoxesIcon />
                </EmptyMedia>
                <EmptyTitle>No commodity configured</EmptyTitle>
                <EmptyDescription>
                  Add a commodity in settings to show this farmer&apos;s stock
                  matrix.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              {showFilterTabs ? (
                <>
                  <Tabs
                    value={activeFilterKey}
                    onValueChange={setFilterKey}
                    className="gap-0"
                  >
                    <TabsList
                      variant="line"
                      className="h-auto w-full justify-start gap-0 overflow-x-auto rounded-none p-0"
                    >
                      {filterTabs.map((tab) => (
                        <TabsTrigger
                          key={tab.key}
                          value={tab.key}
                          className="text-muted-foreground data-active:text-foreground h-9 flex-none rounded-none px-0 pr-4 text-xs font-semibold tracking-wide uppercase after:bg-primary sm:pr-5 sm:text-sm"
                        >
                          {tab.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                  <Separator className="bg-border/60" />
                </>
              ) : null}

              <Tabs
                value={metric}
                onValueChange={(value) => setMetric(value as StockMetric)}
                className="gap-0"
              >
                <TabsList className="bg-muted h-10 w-full max-w-md gap-0 rounded-full p-1 shadow-none group-data-horizontal/tabs:h-10 sm:w-fit">
                  {METRIC_TABS.map((tab) => (
                    <TabsTrigger
                      key={tab.key}
                      value={tab.key}
                      className="text-muted-foreground data-active:text-foreground relative h-8 flex-1 rounded-full px-3 text-xs font-medium shadow-none transition-colors data-active:bg-transparent data-active:font-semibold data-active:shadow-none sm:flex-none sm:px-3.5 sm:text-sm dark:data-active:bg-transparent"
                    >
                      {metric === tab.key ? (
                        <motion.span
                          layoutId="farmer-stock-metric-pill"
                          className="bg-background absolute inset-0 rounded-full shadow-sm"
                          transition={indicatorSpring}
                        />
                      ) : null}
                      <span className="relative z-10 tabular-nums">
                        {tab.label}{' '}
                        <span
                          className={cn(
                            'font-semibold',
                            metric === tab.key
                              ? 'text-primary'
                              : 'text-muted-foreground',
                          )}
                        >
                          ({formatQuantity(totals[tab.key])})
                        </span>
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              {summary.sizes.length === 0 ? (
                <Empty className="border-border/60 border py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <BoxesIcon />
                    </EmptyMedia>
                    <EmptyTitle>No bag sizes</EmptyTitle>
                    <EmptyDescription>
                      Add commodity sizes in settings to show the stock matrix.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : !hasStock ? (
                <Empty className="border-border/60 border py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <BoxesIcon />
                    </EmptyMedia>
                    <EmptyTitle>No bags on record</EmptyTitle>
                    <EmptyDescription>
                      Incoming gate passes for this farmer will fill the matrix
                      by variety and size.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeFilterKey}-${metric}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="border-border/50 -mx-5 -mb-5 border-t sm:-mx-6 sm:-mb-6"
                  >
                    <Table className="min-w-[36rem]">
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead
                            style={stickyVarietyStyle}
                            className="bg-card text-muted-foreground sticky left-0 z-20 h-11 border-r border-border/50 px-5 text-left text-xs font-medium tracking-wide shadow-[2px_0_8px_-4px_rgba(0,0,0,0.08)] sm:px-6"
                          >
                            Varieties
                          </TableHead>
                          {summary.sizes.map((size) => (
                            <TableHead
                              key={size.id}
                              className="text-muted-foreground h-11 min-w-[4.5rem] px-3 text-right text-xs font-medium tracking-wide"
                            >
                              {size.label}
                            </TableHead>
                          ))}
                          <TableHead className="text-muted-foreground h-11 min-w-[4.75rem] px-5 text-right text-xs font-medium tracking-wide sm:px-6">
                            Total
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pivotRows.map((row) => (
                          <TableRow
                            key={row.varietyKey}
                            className="group/row hover:bg-muted/30"
                          >
                            <TableCell
                              style={stickyVarietyStyle}
                              className="bg-card group-hover/row:bg-muted/30 sticky left-0 z-10 border-r border-border/50 px-5 font-medium shadow-[2px_0_8px_-4px_rgba(0,0,0,0.08)] sm:px-6"
                            >
                              <span className="truncate">{row.varietyLabel}</span>
                            </TableCell>
                            {summary.sizes.map((size) => (
                              <QuantityCell
                                key={size.id}
                                value={
                                  row.quantitiesBySizeId.get(size.id) ?? 0
                                }
                              />
                            ))}
                            <TableCell className="text-primary px-5 py-2.5 text-right font-semibold tabular-nums sm:px-6">
                              {formatQuantity(row.total)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                      <TableFooter className="bg-muted/40">
                        <TableRow className="hover:bg-transparent">
                          <TableCell
                            style={stickyVarietyStyle}
                            className="bg-muted/40 sticky left-0 z-10 border-r border-border/50 px-5 font-semibold shadow-[2px_0_8px_-4px_rgba(0,0,0,0.08)] sm:px-6"
                          >
                            Bag Total
                          </TableCell>
                          {summary.sizes.map((size) => (
                            <TableCell
                              key={size.id}
                              className="px-3 py-2.5 text-right font-semibold tabular-nums"
                            >
                              {formatQuantity(
                                footer.bySize.get(size.id) ?? 0,
                              )}
                            </TableCell>
                          ))}
                          <TableCell className="text-primary px-5 py-2.5 text-right font-semibold tabular-nums sm:px-6">
                            {formatQuantity(footer.grand)}
                          </TableCell>
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </motion.div>
                </AnimatePresence>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </MotionConfig>
  )
}
