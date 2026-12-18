import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type ColumnOrderState,
  type GroupingState,
  type OnChangeFn,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { FileTextIcon, Loader2Icon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { toast } from '@/components/ui/toast'
import { TransferStockReportTable } from '@/features/transfer-stock-report/components/transfer-stock-report-table'
import { TransferStockReportToolbar } from '@/features/transfer-stock-report/components/transfer-stock-report-toolbar'
import { useStockTransferReport } from '@/features/transfer-stock-report/hooks/use-stock-transfer-report'
import { useTransferStockReportExportExcel } from '@/features/transfer-stock-report/hooks/use-transfer-stock-report-export-excel'
import { useTransferStockReportExportPdf } from '@/features/transfer-stock-report/hooks/use-transfer-stock-report-export-pdf'
import {
  DEFAULT_TRANSFER_STOCK_REPORT_FILTERS,
  type StockTransferReportParams,
  type TransferStockReportFilters,
} from '@/features/transfer-stock-report/types'
import { assignTransferStockReportSerialNumbers } from '@/features/transfer-stock-report/utils/assign-serial-numbers'
import { buildTransferStockReportExportData } from '@/features/transfer-stock-report/utils/build-transfer-stock-report-pdf-data'
import {
  TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_DONE_MESSAGE,
  TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_MESSAGE,
  openTransferStockReportPreview,
} from '@/features/transfer-stock-report/utils/preview-transfer-stock-report-html'
import { getTransferStockReportColumns } from '@/features/transfer-stock-report/utils/report-columns'
import {
  advancedReportGlobalFilterFn,
  selectedValuesFilterFn,
  type AdvancedReportGlobalFilter,
} from '@/features/transfer-stock-report/utils/report-filter-fns'
import {
  buildTransferStockReportIndex,
  collectSizeColumns,
  filterRowsBySearch,
  getTransferStockReportRowId,
  hasAnyWeight,
} from '@/features/transfer-stock-report/utils/report-helpers'
import {
  createDefaultTransferStockReportViewState,
  type TransferStockReportViewState,
} from '@/features/transfer-stock-report/utils/report-view-state'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

export function TransferStockReportPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const commoditiesQuery = useCommodities(organizationId)

  const [filters, setFilters] = useState<TransferStockReportFilters>(
    DEFAULT_TRANSFER_STOCK_REPORT_FILTERS,
  )
  const [showLocation, setShowLocation] = useState(true)
  const [viewState, setViewState] = useState<TransferStockReportViewState>(() =>
    createDefaultTransferStockReportViewState(),
  )
  const previewWindowRef = useRef<Window | null>(null)
  const columnsInitializedRef = useRef(false)

  const reportParams = useMemo<StockTransferReportParams>(
    () => ({
      fromDate: filters.fromDate,
      toDate: filters.toDate,
    }),
    [filters.fromDate, filters.toDate],
  )

  const reportQuery = useStockTransferReport(organizationId, reportParams)
  const report = reportQuery.data
  const isPending = reportQuery.isPending && !reportQuery.isPlaceholderData
  const isRefreshing = reportQuery.isFetching

  const transfers = useMemo(
    () => report?.stockTransfers ?? [],
    [report?.stockTransfers],
  )

  // Serial numbers are assigned on the full loaded set (entry date, then transfer
  // number) so they stay stable while filtering, searching and sorting.
  const rows = useMemo(
    () => assignTransferStockReportSerialNumbers(transfers),
    [transfers],
  )

  const preferences = preferencesQuery.data ?? null

  const index = useMemo(() => buildTransferStockReportIndex(rows), [rows])

  const searchedRows = useMemo(
    () => filterRowsBySearch(rows, index, filters.q),
    [rows, index, filters.q],
  )

  const sizeColumns = useMemo(
    () => collectSizeColumns(transfers, commoditiesQuery.data ?? []),
    [commoditiesQuery.data, transfers],
  )

  const showWeight =
    Boolean(preferences?.enableWeightTracking) || hasAnyWeight(transfers)

  const columns = useMemo(
    () =>
      getTransferStockReportColumns({
        sizeColumns,
        index,
        showWeight,
        showLocation,
      }),
    [index, showLocation, showWeight, sizeColumns],
  )

  const columnIdSignature = columns.map((column) => column.id).join('\0')
  const columnIdSet = useMemo(
    () => new Set(columnIdSignature.split('\0')),
    [columnIdSignature],
  )

  // Apply the saved column view once, after the first report load defines the size columns.
  useEffect(() => {
    if (!report || columnsInitializedRef.current) return
    setViewState(
      createDefaultTransferStockReportViewState(columnIdSignature.split('\0')),
    )
    columnsInitializedRef.current = true
  }, [columnIdSignature, report])

  const activeColumnFilters = useMemo(
    () => viewState.columnFilters.filter((filter) => columnIdSet.has(filter.id)),
    [columnIdSet, viewState.columnFilters],
  )

  const activeGrouping = useMemo(
    () =>
      viewState.grouping.filter((columnId) => columnIdSet.has(columnId)),
    [columnIdSet, viewState.grouping],
  )

  const onColumnFiltersChange = useCallback<OnChangeFn<ColumnFiltersState>>(
    (updater) =>
      setViewState((current) => ({
        ...current,
        columnFilters:
          typeof updater === 'function'
            ? updater(current.columnFilters)
            : updater,
      })),
    [],
  )
  const onColumnVisibilityChange = useCallback<OnChangeFn<VisibilityState>>(
    (updater) =>
      setViewState((current) => ({
        ...current,
        columnVisibility:
          typeof updater === 'function'
            ? updater(current.columnVisibility)
            : updater,
      })),
    [],
  )
  const onColumnOrderChange = useCallback<OnChangeFn<ColumnOrderState>>(
    (updater) =>
      setViewState((current) => ({
        ...current,
        columnOrder:
          typeof updater === 'function'
            ? updater(current.columnOrder)
            : updater,
      })),
    [],
  )
  const onGroupingChange = useCallback<OnChangeFn<GroupingState>>(
    (updater) =>
      setViewState((current) => ({
        ...current,
        grouping:
          typeof updater === 'function' ? updater(current.grouping) : updater,
      })),
    [],
  )
  const onSortingChange = useCallback<OnChangeFn<SortingState>>(
    (updater) =>
      setViewState((current) => ({
        ...current,
        sorting:
          typeof updater === 'function' ? updater(current.sorting) : updater,
      })),
    [],
  )
  const onGlobalFilterChange = useCallback<
    OnChangeFn<AdvancedReportGlobalFilter>
  >(
    (updater) =>
      setViewState((current) => ({
        ...current,
        globalFilter:
          typeof updater === 'function'
            ? updater(current.globalFilter)
            : updater,
      })),
    [],
  )

  // Single filtering / sorting pipeline; the display table only paginates and groups.
  const controlTable = useReactTable({
    data: searchedRows,
    columns,
    defaultColumn: {
      filterFn: selectedValuesFilterFn,
      enableGrouping: false,
    },
    globalFilterFn: advancedReportGlobalFilterFn,
    state: {
      columnFilters: activeColumnFilters,
      columnVisibility: viewState.columnVisibility,
      columnOrder: viewState.columnOrder,
      grouping: activeGrouping,
      sorting: viewState.sorting,
      globalFilter: viewState.globalFilter,
    },
    onColumnFiltersChange,
    onColumnVisibilityChange,
    onColumnOrderChange,
    onGroupingChange,
    onSortingChange,
    onGlobalFilterChange,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getRowId: getTransferStockReportRowId,
  })

  const sortedRowModel = controlTable.getSortedRowModel()
  const filteredRows = useMemo(
    () => sortedRowModel.rows.map((row) => row.original),
    [sortedRowModel],
  )

  const onApply = useCallback((next: TransferStockReportFilters) => {
    setFilters(next)
  }, [])

  const onReset = useCallback(() => {
    setFilters(DEFAULT_TRANSFER_STOCK_REPORT_FILTERS)
  }, [])

  const buildReportData = useCallback(() => {
    const extraFilterLines: string[] = []
    if (activeColumnFilters.length > 0) {
      const labels = activeColumnFilters.map(
        (filter) =>
          controlTable.getColumn(filter.id)?.columnDef.meta?.filterLabel ??
          filter.id,
      )
      extraFilterLines.push(`Column filters: ${labels.join(', ')}`)
    }
    const advancedCount = viewState.globalFilter.conditions.filter(
      (condition) =>
        condition.operator === 'isEmpty' ||
        condition.operator === 'isNotEmpty' ||
        condition.value.trim().length > 0,
    ).length
    if (advancedCount > 0) {
      extraFilterLines.push(
        `Advanced filters: ${advancedCount} condition${advancedCount === 1 ? '' : 's'} (${viewState.globalFilter.logic})`,
      )
    }

    return buildTransferStockReportExportData({
      rows: filteredRows,
      index,
      columnIds: controlTable.getVisibleLeafColumns().map((column) => column.id),
      filters,
      showLocation,
      extraFilterLines,
    })
    // Column visibility / order live in `viewState`; re-bind when they change.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeColumnFilters,
    controlTable,
    filteredRows,
    filters,
    index,
    showLocation,
    viewState.columnOrder,
    viewState.columnVisibility,
    viewState.globalFilter,
  ])

  const pdfExport = useTransferStockReportExportPdf({ buildReportData })
  const {
    exportExcel,
    isExporting: isExportingExcel,
    buildPreview,
    coldStorageName,
  } = useTransferStockReportExportExcel({ buildReportData })

  const hasRows = rows.length > 0
  const exportDisabled =
    isPending || Boolean(reportQuery.error && !report) || filteredRows.length === 0

  const notifyPreviewDownloadComplete = useCallback(() => {
    const previewWindow = previewWindowRef.current
    if (!previewWindow || previewWindow.closed) return
    previewWindow.postMessage(
      { type: TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_DONE_MESSAGE },
      window.location.origin,
    )
  }, [])

  const handleExportExcel = useCallback(async () => {
    try {
      await exportExcel()
    } finally {
      notifyPreviewDownloadComplete()
    }
  }, [exportExcel, notifyPreviewDownloadComplete])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return
      if (event.data?.type !== TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_MESSAGE) return
      void handleExportExcel()
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [handleExportExcel])

  const handlePreview = useCallback(() => {
    try {
      const built = buildPreview()
      if (!built) {
        toast.add({ type: 'error', title: 'No rows to preview' })
        return
      }

      previewWindowRef.current = openTransferStockReportPreview({
        preview: built.preview,
        coldStorageName,
        reportTitle: 'Transfer stock report',
      })
    } catch (error) {
      toast.add({
        type: 'error',
        title:
          error instanceof Error
            ? error.message
            : 'Failed to open report preview',
      })
    }
  }, [buildPreview, coldStorageName])

  const resetKey = useMemo(
    () =>
      JSON.stringify([
        filters,
        activeColumnFilters,
        viewState.globalFilter,
        rows.length,
      ]),
    [activeColumnFilters, filters, rows.length, viewState.globalFilter],
  )

  return (
    <div className="flex w-full min-w-0 min-h-0 flex-1 flex-col gap-4">
      <section className="border-border bg-card text-card-foreground w-full min-w-0 overflow-hidden rounded-xl border shadow-sm">
        <div className="border-border/60 bg-muted/20 border-b px-4 py-4 sm:px-6">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading text-foreground truncate text-xl font-semibold tracking-tight sm:text-2xl">
                Transfer stock report
              </h1>
              <p className="text-muted-foreground text-sm">
                {isPending ? (
                  'Loading report...'
                ) : (
                  <>
                    <span className="text-foreground font-medium tabular-nums">
                      {filteredRows.length.toLocaleString('en-IN')}
                    </span>{' '}
                    {filteredRows.length === 1
                      ? 'stock transfer'
                      : 'stock transfers'}
                    {report ? (
                      <>
                        {' · '}
                        <span className="text-foreground font-medium tabular-nums">
                          {report.totalBags.toLocaleString('en-IN')}
                        </span>{' '}
                        total bags in range
                      </>
                    ) : null}
                  </>
                )}
              </p>
            </div>

            <Badge
              variant="secondary"
              className="border-border/60 bg-background/80 text-foreground w-fit gap-1.5 rounded-full px-2.5"
            >
              <span className="bg-primary size-1.5 rounded-full" aria-hidden />
              {isRefreshing ? 'Refreshing' : 'Live API'}
            </Badge>
          </div>
        </div>

        <TransferStockReportToolbar
          className="px-4 py-3 sm:px-6 sm:py-4"
          filters={filters}
          onApply={onApply}
          onReset={onReset}
          onRefresh={() => void reportQuery.refetch()}
          controlTable={hasRows ? controlTable : null}
          isLoading={isPending}
          isRefreshing={isRefreshing}
          isExportingPdf={pdfExport.isExporting}
          isExportingExcel={isExportingExcel}
          onExportPdf={() => void pdfExport.exportPdf()}
          onExportExcel={() => void handleExportExcel()}
          onPreview={handlePreview}
          exportDisabled={exportDisabled}
        />
      </section>

      {!organizationId ? (
        <Empty className="bg-card w-full rounded-xl border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>Select a cold storage</EmptyTitle>
            <EmptyDescription>
              Choose a cold storage to see its transfer stock report.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {reportQuery.error ? (
            <div
              className="border-destructive/30 bg-destructive/10 text-destructive flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
              role="alert"
            >
              <span>
                {reportQuery.error instanceof ApiError &&
                reportQuery.error.message
                  ? reportQuery.error.message
                  : 'Could not load the transfer stock report.'}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void reportQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : null}

          {isPending ? (
            <section className="border-border bg-card text-card-foreground w-full overflow-hidden rounded-xl border shadow-sm">
              <div
                className="text-muted-foreground flex min-h-56 items-center justify-center gap-2 p-6 text-sm"
                aria-busy="true"
              >
                <Loader2Icon className="size-4 animate-spin" aria-hidden />
                Loading transfer stock report...
              </div>
            </section>
          ) : !hasRows && !reportQuery.error ? (
            <Empty className="bg-card w-full rounded-xl border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileTextIcon />
                </EmptyMedia>
                <EmptyTitle>No stock transfers found</EmptyTitle>
                <EmptyDescription>
                  Try changing the date range.
                </EmptyDescription>
              </EmptyHeader>
              <Button variant="outline" onClick={onReset}>
                Reset filters
              </Button>
            </Empty>
          ) : hasRows ? (
            <TransferStockReportTable
              rows={filteredRows}
              columns={columns}
              sizeColumns={sizeColumns}
              index={index}
              columnVisibility={viewState.columnVisibility}
              columnOrder={viewState.columnOrder}
              grouping={activeGrouping}
              sorting={viewState.sorting}
              onSortingChange={onSortingChange}
              resetKey={resetKey}
              showLocation={showLocation}
              onShowLocationChange={setShowLocation}
            />
          ) : null}
        </>
      )}
    </div>
  )
}
