import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getGroupedRowModel,
  getSortedRowModel,
  useReactTable,
  type Cell,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnOrderState,
  type ExpandedState,
  type VisibilityState,
  type GroupingState,
  type Row,
  type SortingState,
} from '@tanstack/react-table'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronRightIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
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
import {
  getStockLedgerRowBagTotal,
  sumStockLedgerRowSizeColumn,
  type StockLedgerTableRow,
} from '@/features/people/stock-ledger/utils/build-stock-ledger-rows'
import {
  advancedStockLedgerGlobalFilterFn,
  selectedValuesFilterFn,
  type AdvancedStockLedgerGlobalFilter,
} from '@/features/people/stock-ledger/utils/stock-ledger-filter-fns'
import {
  CLOSING_BALANCE_ROW_CLASS,
  getCellClassName,
  getColumnAlign,
  getFooterClassName,
  getHeadClassName,
  INCOMING_TOTAL_ROW_CLASS,
  OPENING_BALANCE_ROW_CLASS,
  STICKY_TABLE_SCROLL_CLASS,
  TABLE_GRID_CLASS,
} from '@/lib/table/table-chrome'
import { useStickyTableScroll } from '@/lib/table/use-sticky-table-scroll'
import { cn } from '@/lib/utils'

const bagFormatter = new Intl.NumberFormat('en-IN')

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (sorted === 'asc') return <ArrowUpIcon className="size-3.5 opacity-70" />
  if (sorted === 'desc') return <ArrowDownIcon className="size-3.5 opacity-70" />
  return (
    <ArrowUpDownIcon className="text-muted-foreground size-3.5 opacity-50" />
  )
}

function renderGroupedCell(
  row: Row<StockLedgerTableRow>,
  cell: Cell<StockLedgerTableRow, unknown>,
) {
  const canExpand = row.getCanExpand()

  return (
    <button
      type="button"
      className={cn(
        'text-foreground flex w-full min-w-0 items-center gap-1.5 text-left font-medium',
        canExpand ? 'cursor-pointer' : 'cursor-default',
      )}
      onClick={row.getToggleExpandedHandler()}
      disabled={!canExpand}
    >
      <ChevronRightIcon
        className={cn(
          'text-muted-foreground size-4 shrink-0 transition-transform',
          row.getIsExpanded() && 'rotate-90',
        )}
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        {flexRender(cell.column.columnDef.cell, cell.getContext())}
      </span>
      <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
        ({row.subRows.length})
      </span>
    </button>
  )
}

function renderDataCell(
  row: Row<StockLedgerTableRow>,
  cell: Cell<StockLedgerTableRow, unknown>,
) {
  if (cell.getIsGrouped()) {
    return renderGroupedCell(row, cell)
  }

  if (cell.getIsAggregated()) {
    return flexRender(
      cell.column.columnDef.aggregatedCell ?? cell.column.columnDef.cell,
      cell.getContext(),
    )
  }

  if (cell.getIsPlaceholder()) {
    return null
  }

  return flexRender(cell.column.columnDef.cell, cell.getContext())
}

function getTableRowClassName(row: Row<StockLedgerTableRow>) {
  if (row.original.kind === 'opening-balance') {
    return OPENING_BALANCE_ROW_CLASS
  }

  return cn(
    'border-0',
    row.getIsGrouped()
      ? 'bg-muted/50 font-medium hover:bg-muted/50'
      : 'even:bg-muted/20 hover:bg-muted/40',
  )
}

type StockLedgerTableProps = {
  title: string
  subtitle: string
  rows: StockLedgerTableRow[]
  columns: ColumnDef<StockLedgerTableRow>[]
  sizeColumns: string[]
  sectionMode: 'incoming' | 'outgoing'
  closingBalance: number
  columnVisibility: VisibilityState
  columnOrder: ColumnOrderState
  columnFilters: ColumnFiltersState
  globalFilter: AdvancedStockLedgerGlobalFilter
  grouping: GroupingState
}

export function StockLedgerTable({
  title,
  subtitle,
  rows,
  columns,
  sizeColumns,
  sectionMode,
  closingBalance,
  columnVisibility,
  columnOrder,
  columnFilters,
  globalFilter,
  grouping,
}: StockLedgerTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [expanded, setExpanded] = useState<ExpandedState>({})
  const isGroupingActive = grouping.length > 0
  const groupingSignature = grouping.join('\0')

  useEffect(() => {
    setExpanded(groupingSignature.length > 0 ? true : {})
  }, [groupingSignature])

  const filterTable = useReactTable({
    data: rows,
    columns,
    state: {
      columnFilters,
      globalFilter,
    },
    defaultColumn: {
      filterFn: selectedValuesFilterFn,
      enableGrouping: false,
    },
    globalFilterFn: advancedStockLedgerGlobalFilterFn,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getRowId: (row, index) =>
      row.kind === 'opening-balance'
        ? 'opening-balance'
        : `${row.entry?.id ?? index}:${row.varietySlice ?? ''}`,
  })

  const filteredRowModel = filterTable.getFilteredRowModel()
  const filteredRows = useMemo(
    () => filteredRowModel.rows.map((row) => row.original),
    [filteredRowModel],
  )

  const pinnedRows = useMemo(
    () =>
      isGroupingActive
        ? filteredRows.filter((row) => row.kind === 'opening-balance')
        : [],
    [filteredRows, isGroupingActive],
  )

  const groupableRows = useMemo(
    () =>
      isGroupingActive
        ? filteredRows.filter((row) => row.kind !== 'opening-balance')
        : filteredRows,
    [filteredRows, isGroupingActive],
  )

  const gatePassRows = useMemo(
    () => filteredRows.filter((row) => row.kind === 'gate-pass'),
    [filteredRows],
  )

  const filterSignature = JSON.stringify({
    columnFilters,
    globalFilter,
    grouping,
  })

  const pagination = usePagination(
    groupableRows,
    `${sectionMode}|${rows.length}|${filterSignature}`,
  )

  const pageRows = isGroupingActive ? groupableRows : pagination.pageRows

  const {
    scrollRef,
    onScroll,
    isHeaderScrolled,
    isFooterElevated,
    resetScrollTop,
  } = useStickyTableScroll({
    deps: [pageRows.length, columns.length, pinnedRows.length],
  })

  useEffect(() => {
    resetScrollTop()
  }, [pagination.currentPage, resetScrollTop])

  const pinnedTable = useReactTable({
    data: pinnedRows,
    columns,
    state: {
      columnVisibility,
      columnOrder,
    },
    getCoreRowModel: getCoreRowModel(),
    getRowId: () => 'opening-balance',
  })

  const table = useReactTable({
    data: pageRows,
    columns,
    defaultColumn: {
      enableGrouping: false,
    },
    state: {
      sorting,
      columnVisibility,
      columnOrder,
      grouping,
      expanded,
    },
    onSortingChange: setSorting,
    onExpandedChange: setExpanded,
    groupedColumnMode: 'reorder',
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getRowId: (row, index) =>
      row.kind === 'opening-balance'
        ? 'opening-balance'
        : `${row.entry?.id ?? index}:${row.varietySlice ?? ''}`,
  })

  const footerSizeTotals = useMemo(() => {
    if (sectionMode === 'incoming') {
      return Object.fromEntries(
        sizeColumns.map((size) => [
          size,
          sumStockLedgerRowSizeColumn(gatePassRows, size),
        ]),
      )
    }

    const opening = filteredRows.find((row) => row.kind === 'opening-balance')
    return Object.fromEntries(
      sizeColumns.map((size) => {
        const openingTotal = opening?.sizeTotals?.[size] ?? 0
        const outgoingTotal = sumStockLedgerRowSizeColumn(gatePassRows, size)
        return [size, openingTotal - outgoingTotal]
      }),
    )
  }, [filteredRows, gatePassRows, sectionMode, sizeColumns])

  const outgoingRowBagsTotal = useMemo(
    () =>
      gatePassRows.reduce(
        (sum, row) => sum + getStockLedgerRowBagTotal(row),
        0,
      ),
    [gatePassRows],
  )

  const totalBags =
    sectionMode === 'incoming' ? outgoingRowBagsTotal : closingBalance

  const visibleColumns = table.getVisibleLeafColumns()
  const footerLabel =
    sectionMode === 'incoming' ? 'Totals' : 'Closing Balance'
  const footerRowClassName =
    sectionMode === 'outgoing'
      ? CLOSING_BALANCE_ROW_CLASS
      : INCOMING_TOTAL_ROW_CLASS

  const footerContentsByColumnId = useMemo(() => {
    const contents = new Map<string, ReactNode>()

    visibleColumns.forEach((column, columnIndex) => {
      if (columnIndex === 0) {
        contents.set(
          column.id,
          sectionMode === 'outgoing' ? (
            <span className="text-primary font-semibold">{footerLabel}</span>
          ) : (
            <span className="font-semibold">{footerLabel}</span>
          ),
        )
        return
      }

      if (column.id.startsWith('size:')) {
        const size = column.id.slice('size:'.length)
        contents.set(
          column.id,
          <span className="tabular-nums font-semibold">
            {bagFormatter.format(footerSizeTotals[size] ?? 0)}
          </span>,
        )
        return
      }

      if (column.id === 'rowBags') {
        contents.set(
          column.id,
          <span className="tabular-nums font-semibold">
            {bagFormatter.format(
              sectionMode === 'incoming' ? totalBags : outgoingRowBagsTotal,
            )}
          </span>,
        )
        return
      }

      if (column.id === 'runningTotal') {
        contents.set(
          column.id,
          <span className="tabular-nums font-semibold">
            {bagFormatter.format(closingBalance)}
          </span>,
        )
        return
      }

      contents.set(column.id, null)
    })

    return contents
  }, [
    closingBalance,
    footerLabel,
    footerSizeTotals,
    outgoingRowBagsTotal,
    sectionMode,
    totalBags,
    visibleColumns,
  ])

  const pinnedTableRows = pinnedTable.getRowModel().rows
  const bodyRows = table.getRowModel().rows

  return (
    <section className="border-border bg-card text-card-foreground overflow-hidden rounded-xl border shadow-sm">
      <div className="border-border/60 bg-muted/20 flex flex-col gap-2 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0 space-y-1">
          <h2 className="font-heading text-foreground text-base font-semibold">
            {title}
          </h2>
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5">
          <span className="tabular-nums">{gatePassRows.length}</span>
          rows
        </Badge>
      </div>

      {filteredRows.length === 0 ? (
        <div className="text-muted-foreground px-4 py-10 text-center text-sm">
          No {sectionMode} gate passes match the current filters.
        </div>
      ) : (
        <>
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className={STICKY_TABLE_SCROLL_CLASS}
          >
            <Table className={TABLE_GRID_CLASS}>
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
                      const canSort = header.column.getCanSort()
                      const sorted = header.column.getIsSorted()
                      return (
                        <TableHead
                          key={header.id}
                          className={cn(
                            'group/head',
                            getHeadClassName(meta, isHeaderScrolled),
                          )}
                          aria-sort={
                            sorted === 'asc'
                              ? 'ascending'
                              : sorted === 'desc'
                                ? 'descending'
                                : 'none'
                          }
                        >
                          {header.isPlaceholder ? null : canSort ? (
                            <button
                              type="button"
                              className={cn(
                                'inline-flex items-center gap-1',
                                align === 'right' && 'w-full justify-end',
                              )}
                              onClick={header.column.getToggleSortingHandler()}
                            >
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                              <SortIcon sorted={sorted} />
                            </button>
                          ) : (
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )
                          )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody className="[&_tr:last-child]:border-0">
                {pinnedTableRows.map((row) => (
                  <TableRow key={row.id} className={getTableRowClassName(row)}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className={getCellClassName(cell.column.columnDef.meta)}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}

                {bodyRows.map((row) => (
                  <TableRow key={row.id} className={getTableRowClassName(row)}>
                    {row.getVisibleCells().map((cell, cellIndex) => (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          getCellClassName(cell.column.columnDef.meta),
                          isGroupingActive &&
                            row.depth > 0 &&
                            'bg-background/40',
                        )}
                        style={
                          isGroupingActive &&
                          row.depth > 0 &&
                          cellIndex === 0
                            ? {
                                paddingLeft: `${row.depth * 1.25 + 0.75}rem`,
                              }
                            : undefined
                        }
                      >
                        {renderDataCell(row, cell)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter
                className={cn(
                  'sticky bottom-0 z-10 border-t-0 backdrop-blur-sm supports-backdrop-filter:bg-transparent',
                  isFooterElevated && 'shadow-border/80 shadow-[0_-1px_0_0]',
                )}
              >
                <TableRow className={footerRowClassName}>
                  {visibleColumns.map((column) => (
                    <TableCell
                      key={column.id}
                      className={getFooterClassName(column.columnDef.meta)}
                    >
                      {footerContentsByColumnId.get(column.id)}
                    </TableCell>
                  ))}
                </TableRow>
              </TableFooter>
            </Table>
          </div>

          {!isGroupingActive ? (
            <ListPaginationFooter
              rangeStart={pagination.rangeStart}
              rangeEnd={pagination.rangeEnd}
              totalItems={groupableRows.length}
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
