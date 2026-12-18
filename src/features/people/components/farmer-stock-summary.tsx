import { useEffect, useMemo, useState } from 'react'
import { BoxesIcon, RefreshCwIcon } from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { DaybookItem } from '@/features/daybook/types'
import { getCommodityById } from '@/features/incoming/utils/incoming-preferences'
import { FarmerStockSummaryCellBreakdownDialog } from '@/features/people/components/farmer-stock-summary-cell-breakdown-dialog'
import {
  FarmerStockSummaryTable,
  type StockSummarySelectedCell,
} from '@/features/people/components/farmer-stock-summary-table'
import { getStockSummaryAccent } from '@/features/people/components/farmer-stock-summary-table-styles'
import { useStockSummaryCellBreakdown } from '@/features/people/hooks/use-stock-summary-cell-breakdown'
import type {
  FarmerGatePassCatalog,
  FarmerStockSummary as FarmerStockSummaryData,
  StockMetric,
  StockSummaryCell,
} from '@/features/people/types'
import { buildFarmerStockSummary } from '@/features/people/utils/build-farmer-stock-summary'
import { ApiError } from '@/lib/api/client'
import { cn } from '@/lib/utils'

const ALL_FILTER_KEY = 'all'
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

function getMetricTabTriggerClassName(metric: StockMetric) {
  const accent = getStockSummaryAccent(metric)
  const isDestructive = accent === 'destructive'

  return cn(
    'relative flex-none shrink-0 rounded-none border-0 bg-transparent px-3 py-2.5 text-sm font-medium shadow-none',
    'text-muted-foreground transition-colors hover:text-foreground',
    isDestructive
      ? 'data-active:bg-transparent data-active:text-destructive data-active:font-semibold'
      : 'data-active:bg-transparent data-active:text-primary data-active:font-semibold',
    isDestructive
      ? 'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-destructive after:opacity-0 after:transition-opacity data-active:after:opacity-100'
      : 'after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-active:after:opacity-100',
    isDestructive
      ? '[&_[data-count]]:text-muted-foreground data-active:[&_[data-count]]:font-medium data-active:[&_[data-count]]:text-destructive/80'
      : '[&_[data-count]]:text-muted-foreground data-active:[&_[data-count]]:font-medium data-active:[&_[data-count]]:text-primary/80',
    'focus-visible:ring-0 focus-visible:outline-none',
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
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  )
}

export function FarmerStockSummary({
  entries,
  catalog,
  entriesPending,
  entriesFetching,
  entriesError,
  onRefreshEntries,
}: {
  entries: DaybookItem[]
  catalog: FarmerGatePassCatalog | undefined
  entriesPending: boolean
  entriesFetching: boolean
  entriesError: Error | null
  onRefreshEntries: () => void
}) {
  const commodities = catalog?.commodities ?? []
  const defaultCommodityId =
    catalog?.defaultCommodityId || commodities[0]?.id || null
  const selectedCommodity =
    getCommodityById(commodities, defaultCommodityId ?? '') ?? commodities[0]

  const [filterKey, setFilterKey] = useState(ALL_FILTER_KEY)
  const [metric, setMetric] = useState<StockMetric>('current')
  const [selectedCell, setSelectedCell] =
    useState<StockSummarySelectedCell | null>(null)

  const summary = useMemo(() => {
    if (!selectedCommodity || !catalog) return null
    return buildFarmerStockSummary({
      entries,
      commodity: selectedCommodity,
      stockFilterEnabled: catalog.stockFilterEnabled,
      stockFilters: catalog.stockFilters,
    })
  }, [catalog, entries, selectedCommodity])

  useEffect(() => {
    setSelectedCell(null)
  }, [filterKey, metric])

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

  const isPending = entriesPending

  const isFetching = entriesFetching

  const errorMessage =
    entriesError instanceof ApiError && entriesError.message
      ? entriesError.message
      : entriesError
        ? 'Could not load stock summary'
        : null

  const showFilterTabs =
    Boolean(summary?.stockFilterEnabled) &&
    (summary?.stockFilters.length ?? 0) > 0

  function handleRefresh() {
    onRefreshEntries()
  }

  const stockFilterOptionId =
    activeFilterKey === ALL_FILTER_KEY ? null : activeFilterKey

  const cellBreakdown = useStockSummaryCellBreakdown({
    enabled: selectedCell != null && Boolean(defaultCommodityId),
    entries,
    commodityId: defaultCommodityId ?? '',
    metric,
    varietyId: selectedCell?.varietyId ?? null,
    commoditySizeId: selectedCell?.commoditySizeId ?? '',
    stockFilterOptionId,
  })

  return (
    <MotionConfig reducedMotion="user">
      <section className="flex w-full min-w-0 flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-foreground text-base font-semibold">
              Stock Summary
            </h2>
            <p className="text-muted-foreground mt-0.5 text-sm">
              View stock quantities by current inventory, initial quantities, or
              outgoing quantities.
            </p>
          </div>
          {selectedCommodity ? (
            <Badge variant="secondary" className="shrink-0 font-normal">
              {selectedCommodity.name}
            </Badge>
          ) : null}
        </div>

        <div className="border-border bg-card text-card-foreground overflow-hidden rounded-xl border shadow-sm">
          {isPending ? (
            <div className="p-3 sm:p-4">
              <StockSummarySkeleton />
            </div>
          ) : errorMessage ? (
            <div className="p-3 sm:p-4">
              <Empty className="bg-muted/10 rounded-lg border">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <RefreshCwIcon />
                  </EmptyMedia>
                  <EmptyTitle>Could not load stock summary</EmptyTitle>
                  <EmptyDescription>{errorMessage}</EmptyDescription>
                </EmptyHeader>
                <Button
                  variant="outline"
                  onClick={handleRefresh}
                  disabled={isFetching}
                >
                  Try again
                </Button>
              </Empty>
            </div>
          ) : !summary || !defaultCommodityId ? (
            <div className="p-3 sm:p-4">
              <Empty className="bg-muted/10 rounded-lg border">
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
            </div>
          ) : (
            <>
              <div className="bg-muted/20 space-y-0">
                {showFilterTabs ? (
                  <>
                    <div className="px-3 pt-3 sm:px-4 sm:pt-4">
                      <Tabs
                        value={activeFilterKey}
                        onValueChange={setFilterKey}
                        className="min-w-0"
                      >
                        <div className="-mx-3 overflow-x-auto px-3 sm:-mx-4 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                          <TabsList
                            variant="line"
                            aria-label="Stock ownership filter"
                            className="inline-flex h-auto min-h-10 w-max min-w-full justify-start gap-0 border-0 bg-transparent p-0"
                          >
                            {filterTabs.map((tab) => (
                              <TabsTrigger
                                key={tab.key}
                                value={tab.key}
                                className={getMetricTabTriggerClassName(
                                  'current',
                                )}
                              >
                                {tab.label}
                              </TabsTrigger>
                            ))}
                          </TabsList>
                        </div>
                      </Tabs>
                    </div>
                    <Separator />
                  </>
                ) : null}

                <div className="px-3 py-2 sm:px-4 sm:py-3">
                  <Tabs
                    value={metric}
                    onValueChange={(value) => setMetric(value as StockMetric)}
                    className="min-w-0"
                  >
                    <div className="-mx-3 overflow-x-auto px-3 sm:-mx-4 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      <TabsList
                        variant="line"
                        aria-label="Stock quantity view"
                        className="inline-flex h-auto min-h-10 w-max min-w-full justify-start gap-0 border-0 bg-transparent p-0"
                      >
                        {METRIC_TABS.map((tab) => (
                          <TabsTrigger
                            key={tab.key}
                            value={tab.key}
                            className={getMetricTabTriggerClassName(tab.key)}
                          >
                            <span className="inline-flex items-baseline gap-1.5">
                              <span>{tab.label}</span>
                              <span
                                data-count
                                className="text-xs font-normal tabular-nums"
                              >
                                ({formatQuantity(totals[tab.key])})
                              </span>
                            </span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>
                  </Tabs>
                </div>
              </div>

              <div className="border-border border-t p-3 sm:p-4">
                {summary.sizes.length === 0 ? (
                  <Empty className="bg-muted/10 rounded-lg border">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <BoxesIcon />
                      </EmptyMedia>
                      <EmptyTitle>No bag sizes</EmptyTitle>
                      <EmptyDescription>
                        Add commodity sizes in settings to show the stock
                        matrix.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : !hasStock ? (
                  <Empty className="bg-muted/10 rounded-lg border">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <BoxesIcon />
                      </EmptyMedia>
                      <EmptyTitle>No bags on record</EmptyTitle>
                      <EmptyDescription>
                        Incoming gate passes for this farmer will fill the
                        matrix by variety and size.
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
                    >
                      <FarmerStockSummaryTable
                        rows={pivotRows}
                        sizes={summary.sizes}
                        footerBySize={footer.bySize}
                        grandTotal={footer.grand}
                        metric={metric}
                        onCellSelect={setSelectedCell}
                      />
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </>
          )}
        </div>

        <FarmerStockSummaryCellBreakdownDialog
          open={selectedCell != null}
          onOpenChange={(open) => {
            if (!open) setSelectedCell(null)
          }}
          variety={selectedCell?.varietyLabel ?? ''}
          size={selectedCell?.sizeLabel ?? ''}
          total={selectedCell?.total ?? 0}
          lines={cellBreakdown.lines}
          metric={metric}
          isLoading={cellBreakdown.isLoading}
          isError={cellBreakdown.isError}
          errorMessage={cellBreakdown.errorMessage}
        />
      </section>
    </MotionConfig>
  )
}
