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
import { OutgoingReportTable } from '@/features/outgoing-report/components/outgoing-report-table'
import { OutgoingReportToolbar } from '@/features/outgoing-report/components/outgoing-report-toolbar'
import { useOutgoingGatePassReport } from '@/features/outgoing-report/hooks/use-outgoing-gate-pass-report'
import { useOutgoingReportExportExcel } from '@/features/outgoing-report/hooks/use-outgoing-report-export-excel'
import { useOutgoingReportExportPdf } from '@/features/outgoing-report/hooks/use-outgoing-report-export-pdf'
import {
  DEFAULT_OUTGOING_REPORT_FILTERS,
  type OutgoingGatePassReportParams,
  type OutgoingReportFilters,
} from '@/features/outgoing-report/types'
import { buildOutgoingReportExportData } from '@/features/outgoing-report/utils/build-outgoing-report-pdf-data'
import {
  OUTGOING_REPORT_DOWNLOAD_EXCEL_DONE_MESSAGE,
  OUTGOING_REPORT_DOWNLOAD_EXCEL_MESSAGE,
  openOutgoingReportPreview,
} from '@/features/outgoing-report/utils/preview-outgoing-report-html'
import { getOutgoingReportColumns } from '@/features/outgoing-report/utils/report-columns'
import {
  advancedReportGlobalFilterFn,
  selectedValuesFilterFn,
  type AdvancedReportGlobalFilter,
} from '@/features/outgoing-report/utils/report-filter-fns'
import {
  buildOutgoingReportIndex,
  collectSizeColumns,
  filterPassesBySearch,
  hasAnyWeight,
} from '@/features/outgoing-report/utils/report-helpers'
import {
  expandOutgoingReportRowsByVariety,
  getOutgoingReportRowId,
} from '@/features/outgoing-report/utils/report-row-values'
import {
  createDefaultOutgoingReportViewState,
  type OutgoingReportViewState,
} from '@/features/outgoing-report/utils/report-view-state'
import { shouldShowStockFilter } from '@/features/incoming/utils/incoming-preferences'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

export function OutgoingReportPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const preferencesQuery = useFacilityPreferences(organizationId)
  const commoditiesQuery = useCommodities(organizationId)

  const [filters, setFilters] = useState<OutgoingReportFilters>(
    DEFAULT_OUTGOING_REPORT_FILTERS,
  )
  const [showLocation, setShowLocation] = useState(true)
  const [viewState, setViewState] = useState<OutgoingReportViewState>(() =>
    createDefaultOutgoingReportViewState(),
  )
  const previewWindowRef = useRef<Window | null>(null)
  const columnsInitializedRef = useRef(false)

  const reportParams = useMemo<OutgoingGatePassReportParams>(
    () => ({
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      status: filters.status === 'all' ? undefined : filters.status,
    }),
    [filters.fromDate, filters.status, filters.toDate],
  )

  const reportQuery = useOutgoingGatePassReport(organizationId, reportParams)
  const report = reportQuery.data
  const isPending = reportQuery.isPending && !reportQuery.isPlaceholderData
  const isRefreshing = reportQuery.isFetching

  const passes = useMemo(
    () => report?.outgoingGatePasses ?? [],
    [report?.outgoingGatePasses],
  )

  const preferences = preferencesQuery.data ?? null
  const showStockFilter = shouldShowStockFilter(preferences)

  // Split multi-variety passes into one row per variety while grouping by variety.
  const splitByVariety = viewState.grouping.includes('variety')
  const tableRows = useMemo(
    () => expandOutgoingReportRowsByVariety(passes, splitByVariety),
    [passes, splitByVariety],
  )

  const index = useMemo(() => buildOutgoingReportIndex(tableRows), [tableRows])

  const searchedPasses = useMemo(
    () => filterPassesBySearch(tableRows, index, filters.q),
    [tableRows, index, filters.q],
  )

  const sizeColumns = useMemo(
    () => collectSizeColumns(passes, commoditiesQuery.data ?? []),
    [commoditiesQuery.data, passes],
  )

  const showWeight =
    Boolean(preferences?.enableWeightTracking) || hasAnyWeight(passes)

  const columns = useMemo(
    () =>
      getOutgoingReportColumns({
        sizeColumns,
        index,
        showStockFilter,
        showWeight,
        showLocation,
      }),
    [index, showLocation, showStockFilter, showWeight, sizeColumns],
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
      createDefaultOutgoingReportViewState(columnIdSignature.split('\0')),
    )
    columnsInitializedRef.current = true
  }, [columnIdSignature, report])

  const activeColumnFilters = useMemo(
    () => viewState.columnFilters.filter((filter) => columnIdSet.has(filter.id)),
    [columnIdSet, viewState.columnFilters],
  )

  const activeGrouping = useMemo(
    () =>
      viewState.grouping.filter(
        (columnId) =>
          columnIdSet.has(columnId) &&
          (columnId !== 'stockFilter' || showStockFilter),
      ),
    [columnIdSet, showStockFilter, viewState.grouping],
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
    data: searchedPasses,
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
    getRowId: getOutgoingReportRowId,
  })

  const sortedRowModel = controlTable.getSortedRowModel()
  const filteredRows = useMemo(
    () => sortedRowModel.rows.map((row) => row.original),
    [sortedRowModel],
  )

  const onApply = useCallback((next: OutgoingReportFilters) => {
    setFilters(next)
  }, [])

  const onReset = useCallback(() => {
    setFilters(DEFAULT_OUTGOING_REPORT_FILTERS)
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

    return buildOutgoingReportExportData({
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

  const pdfExport = useOutgoingReportExportPdf({ buildReportData })
  const {
    exportExcel,
    isExporting: isExportingExcel,
    buildPreview,
    coldStorageName,
  } = useOutgoingReportExportExcel({ buildReportData })

  const hasRows = passes.length > 0
  const exportDisabled =
    isPending || Boolean(reportQuery.error && !report) || filteredRows.length === 0

  const notifyPreviewDownloadComplete = useCallback(() => {
    const previewWindow = previewWindowRef.current
    if (!previewWindow || previewWindow.closed) return
    previewWindow.postMessage(
      { type: OUTGOING_REPORT_DOWNLOAD_EXCEL_DONE_MESSAGE },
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
      if (event.data?.type !== OUTGOING_REPORT_DOWNLOAD_EXCEL_MESSAGE) return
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

      previewWindowRef.current = openOutgoingReportPreview({
        preview: built.preview,
        coldStorageName,
        reportTitle: 'Outgoing report',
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
        passes.length,
        splitByVariety,
      ]),
    [activeColumnFilters, filters, passes.length, splitByVariety, viewState.globalFilter],
  )

  return (
    <div className="flex w-full min-w-0 min-h-0 flex-1 flex-col gap-4">
      <section className="border-border bg-card text-card-foreground w-full min-w-0 overflow-hidden rounded-xl border shadow-sm">
        <div className="border-border/60 bg-muted/20 border-b px-4 py-4 sm:px-6">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading text-foreground truncate text-xl font-semibold tracking-tight sm:text-2xl">
                Outgoing report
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
                      ? 'outgoing gate pass'
                      : 'outgoing gate passes'}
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

        <OutgoingReportToolbar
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
              Choose a cold storage to see its outgoing report.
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
                  : 'Could not load the outgoing report.'}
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
                Loading outgoing report...
              </div>
            </section>
          ) : !hasRows && !reportQuery.error ? (
            <Empty className="bg-card w-full rounded-xl border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FileTextIcon />
                </EmptyMedia>
                <EmptyTitle>No outgoing gate passes found</EmptyTitle>
                <EmptyDescription>
                  Try changing the date range or status.
                </EmptyDescription>
              </EmptyHeader>
              <Button variant="outline" onClick={onReset}>
                Reset filters
              </Button>
            </Empty>
          ) : hasRows ? (
            <OutgoingReportTable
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
