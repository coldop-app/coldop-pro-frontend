import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getGroupedRowModel,
  useReactTable,
  type Cell,
  type Column,
  type ColumnDef,
  type ColumnOrderState,
  type ExpandedState,
  type GroupingState,
  type OnChangeFn,
  type Row,
  type RowData,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ListPaginationFooter } from '@/features/finances/components/list-pagination-footer'
import {
  PAGE_SIZE_OPTIONS,
  usePagination,
} from '@/features/finances/hooks/use-pagination'
import type { IncomingReportQuantityMode } from '@/features/incoming-report/types'
import {
  isSizeColumnId,
  sizeFromColumnId,
} from '@/features/incoming-report/utils/report-cell-text'
import {
  getIncomingReportColumnWidth,
  getIncomingReportTableMinWidth,
} from '@/features/incoming-report/utils/report-column-layout'
import {
  buildSizeFooterTotals,
  formatBags,
  formatWeight,
  sumTotalBags,
  sumTotalWeight,
  type IncomingReportIndex,
} from '@/features/incoming-report/utils/report-helpers'
import {
  getCellClassName,
  getColumnAlign,
  getFooterClassName,
  getHeadClassName,
  TABLE_GRID_CLASS,
  type IncomingReportColumnMeta,
} from '@/features/incoming-report/utils/report-table-chrome'
import type { IncomingGatePassSummary } from '@/features/incoming/types'
import { STICKY_TABLE_SCROLL_CLASS } from '@/lib/table/table-chrome'
import { useStickyTableScroll } from '@/lib/table/use-sticky-table-scroll'
import { cn } from '@/lib/utils'

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (sorted === 'desc') {
    return <ArrowDownIcon className="size-3.5 shrink-0" aria-hidden />
  }
  if (sorted === 'asc') {
    return <ArrowUpIcon className="size-3.5 shrink-0" aria-hidden />
  }
  return <ArrowUpDownIcon className="size-3.5 shrink-0" aria-hidden />
}

function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  sorted,
  align,
  children,
}: {
  column: Column<TData, TValue>
  sorted: false | 'asc' | 'desc'
  align: 'left' | 'right'
  children: ReactNode
}) {
  if (!column.getCanSort()) {
    return (
      <div
        className={cn(
          'flex h-8 items-center',
          align === 'right' ? 'justify-end' : 'justify-start',
        )}
      >
        {children}
      </div>
    )
  }

  return (
    <button
      type="button"
      className={cn(
        'flex w-full min-w-0 items-start gap-1.5 rounded-md text-inherit transition-colors',
        '[overflow-wrap:anywhere] break-words',
        'hover:text-foreground focus-visible:ring-ring/30 focus-visible:ring-2 focus-visible:outline-none',
        align === 'right' ? 'justify-end text-right' : 'justify-between text-left',
      )}
      onClick={column.getToggleSortingHandler()}
    >
      {children}
      <span
        className={cn(
          'text-muted-foreground shrink-0 transition-opacity',
          sorted ? 'opacity-100' : 'opacity-0 group-hover/head:opacity-70',
        )}
      >
        <SortIcon sorted={sorted} />
      </span>
    </button>
  )
}

function renderGroupedCell(
  row: Row<IncomingGatePassSummary>,
  cell: Cell<IncomingGatePassSummary, unknown>,
) {
  const canExpand = row.getCanExpand()

  return (
    <button
      type="button"
      className="text-foreground hover:text-primary focus-visible:ring-ring/30 flex min-w-0 items-center gap-2 rounded-md text-left text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
      style={{ paddingLeft: `${row.depth * 0.75}rem` }}
      onClick={row.getToggleExpandedHandler()}
      aria-expanded={row.getIsExpanded()}
      disabled={!canExpand}
    >
      {canExpand ? (
        row.getIsExpanded() ? (
          <ChevronDownIcon className="text-primary size-4 shrink-0" aria-hidden />
        ) : (
          <ChevronRightIcon className="text-primary size-4 shrink-0" aria-hidden />
        )
      ) : null}
      <span className="min-w-0 break-words">
        {flexRender(cell.column.columnDef.cell, cell.getContext())}
      </span>
      <span className="bg-primary/10 text-primary shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums">
        {row.subRows.length.toLocaleString('en-IN')}
      </span>
    </button>
  )
}

function renderDataCell(
  row: Row<IncomingGatePassSummary>,
  cell: Cell<IncomingGatePassSummary, unknown>,
  meta: IncomingReportColumnMeta | undefined,
) {
  if (cell.getIsGrouped()) return renderGroupedCell(row, cell)
  if (cell.getIsAggregated()) {
    if (meta?.numeric === true && cell.getValue() != null) {
      return (
        <span className="text-foreground font-semibold">
          {flexRender(
            cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell,
            cell.getContext(),
          )}
        </span>
      )
    }
    return flexRender(
      cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell,
      cell.getContext(),
    )
  }
  if (cell.getIsPlaceholder()) return null
  return flexRender(cell.column.columnDef.cell, cell.getContext())
}

function resolveColumnWidth(
  columnId: string,
  meta: IncomingReportColumnMeta | undefined,
): string {
  return meta?.columnWidth ?? getIncomingReportColumnWidth(columnId)
}

type IncomingReportTableProps = {
  /** Rows after column filters, advanced filters and sorting. */
  rows: IncomingGatePassSummary[]
  columns: ColumnDef<IncomingGatePassSummary>[]
  sizeColumns: string[]
  index: IncomingReportIndex
  columnVisibility: VisibilityState
  columnOrder: ColumnOrderState
  grouping: GroupingState
  sorting: SortingState
  onSortingChange: OnChangeFn<SortingState>
  /** Changes whenever filters / data change so pagination returns to page 1. */
  resetKey: string
  quantityMode: IncomingReportQuantityMode
  onQuantityModeChange: (mode: IncomingReportQuantityMode) => void
  showLocation: boolean
  onShowLocationChange: (showLocation: boolean) => void
}

export function IncomingReportTable({
  rows,
  columns,
  sizeColumns,
  index,
  columnVisibility,
  columnOrder,
  grouping,
  sorting,
  onSortingChange,
  resetKey,
  quantityMode,
  onQuantityModeChange,
  showLocation,
  onShowLocationChange,
}: IncomingReportTableProps) {
  const [expanded, setExpanded] = useState<ExpandedState>({})

  const isGroupingActive = grouping.length > 0
  const groupingSignature = grouping.join('\0')

  useEffect(() => {
    setExpanded(groupingSignature.length > 0 ? true : {})
  }, [groupingSignature])

  const pagination = usePagination(
    rows,
    `${resetKey}|${groupingSignature}|${sorting.map((s) => `${s.id}:${s.desc}`).join(',')}`,
  )
  const pageRows = isGroupingActive ? rows : pagination.pageRows

  const {
    scrollRef,
    onScroll,
    isHeaderScrolled,
    isFooterElevated,
    resetScrollTop,
  } = useStickyTableScroll({ deps: [pageRows.length] })

  const table = useReactTable({
    data: pageRows,
    columns,
    defaultColumn: { enableGrouping: false },
    state: {
      sorting,
      columnVisibility,
      columnOrder,
      grouping,
      expanded,
    },
    // Sorting is applied upstream on the full filtered set so it spans pages.
    manualSorting: true,
    onSortingChange,
    onExpandedChange: setExpanded,
    groupedColumnMode: 'reorder',
    getCoreRowModel: getCoreRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getRowId: (row) => row.id,
  })

  const footerSizeTotals = useMemo(
    () => buildSizeFooterTotals(rows, index, sizeColumns),
    [rows, index, sizeColumns],
  )
  const footerTotalBags = useMemo(() => sumTotalBags(rows, index), [rows, index])
  const footerTotalWeight = useMemo(() => sumTotalWeight(rows), [rows])

  const visibleColumns = table.getVisibleLeafColumns()
  const visibleColumnIds = useMemo(
    () => visibleColumns.map((column) => column.id),
    [visibleColumns],
  )
  const tableMinWidth = useMemo(
    () => getIncomingReportTableMinWidth(visibleColumnIds),
    [visibleColumnIds],
  )

  const footerContentsByColumnId = useMemo(() => {
    const contents = new Map<string, ReactNode>()

    visibleColumns.forEach((column, columnIndex) => {
      if (columnIndex === 0) {
        contents.set(
          column.id,
          <span className="text-foreground text-sm font-semibold">Total</span>,
        )
        return
      }

      if (isSizeColumnId(column.id)) {
        contents.set(
          column.id,
          <span className="text-foreground font-semibold tabular-nums">
            {formatBags(footerSizeTotals[sizeFromColumnId(column.id)] ?? 0)}
          </span>,
        )
        return
      }

      if (column.id === 'totalBags') {
        contents.set(
          column.id,
          <span className="text-foreground font-semibold tabular-nums">
            {formatBags(footerTotalBags)}
          </span>,
        )
        return
      }

      if (column.id === 'totalWeight') {
        contents.set(
          column.id,
          <span className="text-foreground font-semibold tabular-nums">
            {formatWeight(footerTotalWeight)}
          </span>,
        )
        return
      }

      contents.set(column.id, null)
    })

    return contents
  }, [
    footerSizeTotals,
    footerTotalBags,
    footerTotalWeight,
    visibleColumns,
  ])

  useEffect(() => {
    resetScrollTop()
  }, [pagination.currentPage, resetScrollTop])

  const bodyRows = table.getRowModel().rows
  const hasDataRows = bodyRows.length > 0

  return (
    <section className="border-border bg-card text-card-foreground w-full min-w-0 overflow-hidden rounded-xl border shadow-sm">
      <div className="border-border/60 bg-muted/20 flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 className="font-heading text-foreground text-base font-semibold">
            Incoming gate passes
          </h2>
          <p className="text-muted-foreground text-sm">
            A simple table for the selected date range.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex items-center gap-2">
            <Switch
              id="incoming-report-show-location"
              size="sm"
              checked={showLocation}
              onCheckedChange={onShowLocationChange}
              aria-label="Show location"
            />
            <Label
              htmlFor="incoming-report-show-location"
              className="cursor-pointer text-sm font-medium"
            >
              Show Location
            </Label>
          </div>

          <div
            role="group"
            aria-label="Quantity view"
            className="bg-muted inline-flex w-fit rounded-lg p-0.5"
          >
            {(['current', 'initial'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={quantityMode === mode}
                onClick={() => onQuantityModeChange(mode)}
                className={cn(
                  'focus-visible:ring-ring/30 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
                  quantityMode === mode
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode === 'current' ? 'Current Qty' : 'Initial Qty'}
              </button>
            ))}
          </div>

          <Badge variant="outline" className="w-fit gap-1.5">
            <span className="tabular-nums">
              {rows.length.toLocaleString('en-IN')}
            </span>
            {rows.length === 1 ? 'row' : 'rows'}
          </Badge>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="text-muted-foreground px-4 py-10 text-center text-sm">
          No incoming gate passes match the current filters.
        </div>
      ) : (
        <>
          <div className="min-w-0 overflow-hidden">
            <div
              ref={scrollRef}
              onScroll={onScroll}
              className={STICKY_TABLE_SCROLL_CLASS}
            >
              <Table
                className={cn(TABLE_GRID_CLASS, 'table-fixed')}
                style={{ minWidth: tableMinWidth }}
              >
                <colgroup>
                  {visibleColumns.map((column) => (
                    <col
                      key={column.id}
                      style={{
                        width: resolveColumnWidth(
                          column.id,
                          column.columnDef.meta,
                        ),
                      }}
                    />
                  ))}
                </colgroup>

                <TableHeader
                  className={cn(
                    'sticky top-0 z-10 [&_tr]:border-0 [&_tr]:hover:bg-transparent',
                    isHeaderScrolled && 'shadow-border/80 shadow-[0_1px_0_0]',
                  )}
                >
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id} className="border-0">
                      {headerGroup.headers.map((header) => {
                        const meta = header.column.columnDef.meta
                        const align = getColumnAlign(meta)
                        const sorted = header.column.getIsSorted()
                        const columnWidth = resolveColumnWidth(
                          header.column.id,
                          meta,
                        )

                        return (
                          <TableHead
                            key={header.id}
                            className={cn(
                              'group/head',
                              getHeadClassName(meta, isHeaderScrolled),
                            )}
                            style={{ width: columnWidth }}
                            aria-sort={
                              sorted === 'asc'
                                ? 'ascending'
                                : sorted === 'desc'
                                  ? 'descending'
                                  : 'none'
                            }
                          >
                            {header.isPlaceholder ? null : (
                              <DataTableColumnHeader
                                column={header.column}
                                sorted={sorted}
                                align={align}
                              >
                                {flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                              </DataTableColumnHeader>
                            )}
                          </TableHead>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableHeader>

                <TableBody className="[&_tr:last-child]:border-0">
                  {hasDataRows ? (
                    bodyRows.map((row) => {
                      const isGroupedRow = row.getIsGrouped()

                      return (
                        <TableRow
                          key={row.id}
                          className={cn(
                            'even:bg-muted/20 hover:bg-muted/40 border-0',
                            isGroupedRow &&
                              'bg-primary/5 even:bg-primary/5 hover:bg-primary/10 [&>td]:border-b-border/60 [&>td]:border-t-border/60 [&>td]:shadow-[inset_0_1px_0_hsl(var(--primary)/0.12)]',
                            !isGroupedRow &&
                              row.original.status === 'voided' &&
                              'text-muted-foreground',
                          )}
                        >
                          {row.getVisibleCells().map((cell) => {
                            const meta = cell.column.columnDef.meta
                            const columnWidth = resolveColumnWidth(
                              cell.column.id,
                              meta,
                            )

                            return (
                              <TableCell
                                key={cell.id}
                                className={cn(
                                  getCellClassName(meta),
                                  isGroupedRow && 'bg-transparent',
                                )}
                                style={{ width: columnWidth }}
                              >
                                {renderDataCell(row, cell, meta)}
                              </TableCell>
                            )
                          })}
                        </TableRow>
                      )
                    })
                  ) : (
                    <TableRow className="border-0">
                      <TableCell
                        colSpan={Math.max(visibleColumns.length, 1)}
                        className="text-muted-foreground h-32 text-center text-sm"
                      >
                        No incoming gate passes found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>

                {hasDataRows ? (
                  <TableFooter
                    className={cn(
                      'sticky bottom-0 z-10 border-0 bg-transparent [&>tr]:border-0',
                      isFooterElevated && 'shadow-border/80 shadow-[0_-1px_0_0]',
                    )}
                  >
                    <TableRow className="border-0 hover:bg-transparent">
                      {visibleColumns.map((column, columnIndex) => {
                        const meta = column.columnDef.meta
                        const footerContent = footerContentsByColumnId.get(
                          column.id,
                        )
                        const columnWidth = resolveColumnWidth(column.id, meta)

                        if (columnIndex === 0) {
                          return (
                            <TableHead
                              key={`footer-${column.id}`}
                              scope="row"
                              className={getFooterClassName(meta)}
                              style={{ width: columnWidth }}
                            >
                              {footerContent}
                            </TableHead>
                          )
                        }

                        return (
                          <TableCell
                            key={`footer-${column.id}`}
                            className={getFooterClassName(meta)}
                            style={{ width: columnWidth }}
                            aria-label={
                              footerContent ? 'column total' : undefined
                            }
                          >
                            {footerContent}
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  </TableFooter>
                ) : null}
              </Table>
            </div>
          </div>

          {!isGroupingActive ? (
            <ListPaginationFooter
              rangeStart={pagination.rangeStart}
              rangeEnd={pagination.rangeEnd}
              totalItems={rows.length}
              itemLabel="gate passes"
              currentPage={pagination.currentPage}
              totalPages={pagination.pageCount}
              pageSize={pagination.pageSize}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageSizeChange={pagination.setPageSize}
              onPreviousPage={pagination.previousPage}
              onNextPage={pagination.nextPage}
              isPreviousDisabled={pagination.isPreviousDisabled}
              isNextDisabled={pagination.isNextDisabled}
            />
          ) : null}
        </>
      )}
    </section>
  )
}
