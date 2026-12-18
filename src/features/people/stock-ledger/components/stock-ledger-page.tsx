import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import {
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  useReactTable,
  type ColumnFiltersState,
  type ColumnOrderState,
  type GroupingState,
  type OnChangeFn,
  type VisibilityState,
} from '@tanstack/react-table'
import { ArrowLeftIcon, FileTextIcon, Loader2Icon } from 'lucide-react'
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
import { useFarmerSuspense } from '@/features/people/hooks/use-farmer'
import { useFarmerGatePasses } from '@/features/people/hooks/use-farmer-gate-passes'
import { StockLedgerTable } from '@/features/people/stock-ledger/components/stock-ledger-table'
import { StockLedgerToolbar } from '@/features/people/stock-ledger/components/stock-ledger-toolbar'
import { useStockLedgerExportExcel } from '@/features/people/stock-ledger/hooks/use-stock-ledger-export-excel'
import { useStockLedgerExportPdf } from '@/features/people/stock-ledger/hooks/use-stock-ledger-export-pdf'
import type { StockLedgerSearch } from '@/features/people/stock-ledger/search'
import { buildStockLedgerSections } from '@/features/people/stock-ledger/utils/build-stock-ledger-rows'
import { filterStockLedgerEntries } from '@/features/people/stock-ledger/utils/filter-stock-ledger-entries'
import {
  collectUniqueBagSizes,
  hasAnyMarka,
  orderBagSizes,
} from '@/features/people/stock-ledger/utils/gate-pass-table-helpers'
import {
  openStockLedgerPreview,
  STOCK_LEDGER_DOWNLOAD_EXCEL_DONE_MESSAGE,
  STOCK_LEDGER_DOWNLOAD_EXCEL_MESSAGE,
} from '@/features/people/stock-ledger/utils/preview-stock-ledger-html'
import {
  toggleStockLedgerGrouping,
  type StockLedgerGroupColumnId,
} from '@/features/people/stock-ledger/utils/stock-ledger-grouping'
import { getStockLedgerColumns } from '@/features/people/stock-ledger/utils/stock-ledger-columns'
import {
  advancedStockLedgerGlobalFilterFn,
  selectedValuesFilterFn,
  type AdvancedStockLedgerGlobalFilter,
} from '@/features/people/stock-ledger/utils/stock-ledger-filter-fns'
import {
  createDefaultStockLedgerViewState,
  type StockLedgerViewState,
} from '@/features/people/stock-ledger/utils/stock-ledger-view-state'
import { buildFarmerStats } from '@/features/people/utils/build-farmer-stats'
import { ApiError } from '@/lib/api/client'

const routeApi = getRouteApi('/_authenticated/people_/$id_/stock-ledger')

export function StockLedgerPage() {
  const { id: farmerAccountId } = routeApi.useParams()
  const { organizationId } = routeApi.useRouteContext()
  const search = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  const { data: farmer } = useFarmerSuspense(organizationId, farmerAccountId)
  const gatePassesQuery = useFarmerGatePasses(organizationId, farmerAccountId)

  const [viewState, setViewState] = useState<StockLedgerViewState>(() =>
    createDefaultStockLedgerViewState(),
  )
  const [showLocation, setShowLocation] = useState(true)
  const previewWindowRef = useRef<Window | null>(null)
  const columnsInitializedRef = useRef(false)

  const entries = useMemo(
    () => gatePassesQuery.data?.items ?? [],
    [gatePassesQuery.data?.items],
  )
  const catalog = gatePassesQuery.data?.catalog
  const entriesPending =
    gatePassesQuery.isPending && !gatePassesQuery.isPlaceholderData

  const filteredEntries = useMemo(
    () => filterStockLedgerEntries(entries, search),
    [entries, search],
  )

  const showStockFilter = Boolean(catalog?.stockFilterEnabled)

  const activeGrouping = useMemo(() => {
    if (showStockFilter) return viewState.grouping
    return viewState.grouping.filter((id) => id !== 'stockFilter')
  }, [showStockFilter, viewState.grouping])

  const sections = useMemo(
    () =>
      buildStockLedgerSections(filteredEntries, {
        splitOutgoingByVariety: activeGrouping.includes('variety'),
      }),
    [activeGrouping, filteredEntries],
  )

  const sizeColumns = useMemo(() => {
    const sizes = collectUniqueBagSizes(filteredEntries)
    return orderBagSizes(sizes, catalog?.commodities ?? [])
  }, [catalog?.commodities, filteredEntries])

  const showMarka = hasAnyMarka(filteredEntries)

  const incomingColumns = useMemo(
    () =>
      getStockLedgerColumns({
        sizeColumns,
        showStockFilter,
        showMarka,
        showLocation,
        sectionMode: 'incoming',
      }),
    [showLocation, showMarka, showStockFilter, sizeColumns],
  )

  const outgoingColumns = useMemo(
    () =>
      getStockLedgerColumns({
        sizeColumns,
        showStockFilter,
        showMarka,
        showLocation,
        sectionMode: 'outgoing',
      }),
    [showLocation, showMarka, showStockFilter, sizeColumns],
  )

  useEffect(() => {
    if (incomingColumns.length === 0 || columnsInitializedRef.current) return

    const columnIds = incomingColumns
      .map((column) => column.id)
      .filter((columnId): columnId is string => Boolean(columnId))

    setViewState(createDefaultStockLedgerViewState(columnIds))
    columnsInitializedRef.current = true
  }, [incomingColumns])

  const onColumnFiltersChange = useCallback<OnChangeFn<ColumnFiltersState>>(
    (updater) => {
      setViewState((current) => ({
        ...current,
        columnFilters:
          typeof updater === 'function'
            ? updater(current.columnFilters)
            : updater,
      }))
    },
    [],
  )

  const onColumnVisibilityChange = useCallback<OnChangeFn<VisibilityState>>(
    (updater) => {
      setViewState((current) => ({
        ...current,
        columnVisibility:
          typeof updater === 'function'
            ? updater(current.columnVisibility)
            : updater,
      }))
    },
    [],
  )

  const onColumnOrderChange = useCallback<OnChangeFn<ColumnOrderState>>(
    (updater) => {
      setViewState((current) => ({
        ...current,
        columnOrder:
          typeof updater === 'function'
            ? updater(current.columnOrder)
            : updater,
      }))
    },
    [],
  )

  const onGroupingChange = useCallback<OnChangeFn<GroupingState>>((updater) => {
    setViewState((current) => ({
      ...current,
      grouping:
        typeof updater === 'function' ? updater(current.grouping) : updater,
    }))
  }, [])

  const onGlobalFilterChange = useCallback<
    OnChangeFn<AdvancedStockLedgerGlobalFilter>
  >((updater) => {
    setViewState((current) => ({
      ...current,
      globalFilter:
        typeof updater === 'function'
          ? updater(current.globalFilter)
          : updater,
    }))
  }, [])

  const combinedGatePassRows = useMemo(
    () => [
      ...sections.incoming.filter((row) => row.kind === 'gate-pass'),
      ...sections.outgoing.filter((row) => row.kind === 'gate-pass'),
    ],
    [sections.incoming, sections.outgoing],
  )

  const controlTable = useReactTable({
    data: combinedGatePassRows,
    columns: incomingColumns,
    defaultColumn: {
      filterFn: selectedValuesFilterFn,
      enableGrouping: false,
    },
    globalFilterFn: advancedStockLedgerGlobalFilterFn,
    state: {
      columnFilters: viewState.columnFilters,
      columnVisibility: viewState.columnVisibility,
      columnOrder: viewState.columnOrder,
      grouping: activeGrouping,
      globalFilter: viewState.globalFilter,
    },
    onColumnFiltersChange,
    onColumnVisibilityChange,
    onColumnOrderChange,
    onGroupingChange,
    onGlobalFilterChange,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    getRowId: (row, index) =>
      `${row.entry?.id ?? index}:${row.varietySlice ?? ''}`,
  })

  const stats = useMemo(
    () =>
      buildFarmerStats(filteredEntries, {
        fromDate: search.fromDate,
        toDate: search.toDate,
      }),
    [filteredEntries, search.fromDate, search.toDate],
  )

  const onApply = useCallback(
    (patch: StockLedgerSearch) => {
      void navigate({
        search: (current) => ({
          ...current,
          ...patch,
        }),
        replace: true,
      })
    },
    [navigate],
  )

  const onReset = useCallback(() => {
    void navigate({
      search: {
        q: undefined,
        fromDate: undefined,
        toDate: undefined,
      },
      replace: true,
    })
  }, [navigate])

  const onToggleGrouping = useCallback((columnId: StockLedgerGroupColumnId) => {
    setViewState((current) => ({
      ...current,
      grouping: toggleStockLedgerGrouping(current.grouping, columnId),
    }))
  }, [])

  const pdfExport = useStockLedgerExportPdf({
    farmer,
    catalog,
    sections,
    sizeColumns,
    stats,
    search,
    showStockFilter,
    showMarka,
    showLocation,
    filteredEntries,
  })

  const {
    exportExcel,
    isExporting: isExportingExcel,
    buildPreview,
    coldStorageName,
  } = useStockLedgerExportExcel({
    farmer,
    catalog,
    sections,
    sizeColumns,
    stats,
    search,
    showStockFilter,
    showMarka,
    showLocation,
    filteredEntries,
  })

  const outgoingClosing =
    sections.outgoing.length > 0
      ? sections.outgoing[sections.outgoing.length - 1]!.runningTotal
      : sections.incomingClosingBalance

  const visibleGatePassCount =
    sections.incoming.filter((row) => row.kind === 'gate-pass').length +
    sections.outgoing.filter((row) => row.kind === 'gate-pass').length

  const hasAnyRows =
    sections.incoming.length > 0 || sections.outgoing.length > 0

  const exportDisabled =
    entriesPending || Boolean(gatePassesQuery.error) || !hasAnyRows

  const notifyPreviewDownloadComplete = useCallback(() => {
    const previewWindow = previewWindowRef.current
    if (!previewWindow || previewWindow.closed) return
    previewWindow.postMessage(
      { type: STOCK_LEDGER_DOWNLOAD_EXCEL_DONE_MESSAGE },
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
      if (event.data?.type !== STOCK_LEDGER_DOWNLOAD_EXCEL_MESSAGE) return
      void handleExportExcel()
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [handleExportExcel])

  const handlePreview = useCallback(() => {
    try {
      const built = buildPreview()
      if (!built) {
        toast.add({
          type: 'error',
          title: 'No rows to preview',
        })
        return
      }

      previewWindowRef.current = openStockLedgerPreview({
        preview: built.preview,
        coldStorageName,
        reportTitle: 'Farmer Stock Ledger',
        dateFrom: search.fromDate,
        dateTo: search.toDate,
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
  }, [buildPreview, coldStorageName, search.fromDate, search.toDate])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:gap-6">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={
            <Link
              to="/people/$id"
              params={{ id: farmerAccountId }}
              search={{
                fromDate: search.fromDate,
                toDate: search.toDate,
              }}
            />
          }
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          Back to Farmer Profile
        </Button>
      </div>

      <div className="border-border bg-card text-card-foreground overflow-hidden rounded-xl border shadow-sm">
        <div className="border-border/60 bg-muted/20 border-b px-4 py-4 sm:px-6">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading text-foreground truncate text-xl font-semibold tracking-tight sm:text-2xl">
                Stock ledger
              </h1>
              <p className="text-muted-foreground text-sm">
                {entriesPending ? (
                  'Loading report...'
                ) : (
                  <>
                    <span className="text-foreground font-medium">
                      {farmer.localName}
                    </span>
                    {' · '}
                    <span className="text-foreground font-medium tabular-nums">
                      {visibleGatePassCount.toLocaleString('en-IN')}
                    </span>{' '}
                    {visibleGatePassCount === 1 ? 'gate pass' : 'gate passes'}
                  </>
                )}
              </p>
            </div>

            <Badge
              variant="secondary"
              className="border-border/60 bg-background/80 text-foreground w-fit gap-1.5"
            >
              <span className="bg-primary size-1.5 rounded-full" aria-hidden />
              {gatePassesQuery.isFetching ? 'Refreshing' : 'Live API'}
            </Badge>
          </div>
        </div>

        <StockLedgerToolbar
          search={search}
          onApply={onApply}
          onReset={onReset}
          onRefresh={() => void gatePassesQuery.refetch()}
          controlTable={hasAnyRows ? controlTable : null}
          grouping={activeGrouping}
          showStockFilterGrouping={showStockFilter}
          onToggleGrouping={onToggleGrouping}
          showLocation={showLocation}
          onShowLocationChange={setShowLocation}
          isLoading={entriesPending}
          isRefreshing={gatePassesQuery.isFetching}
          isExportingPdf={pdfExport.isExporting}
          isExportingExcel={isExportingExcel}
          onExportPdf={pdfExport.exportPdf}
          onExportExcel={() => void handleExportExcel()}
          onPreview={handlePreview}
          exportDisabled={exportDisabled}
        />
      </div>

      {gatePassesQuery.error ? (
        <div
          className="border-destructive/30 bg-destructive/10 text-destructive rounded-xl border px-4 py-3 text-sm"
          role="alert"
        >
          {gatePassesQuery.error instanceof ApiError &&
          gatePassesQuery.error.message
            ? gatePassesQuery.error.message
            : 'Could not load gate passes.'}
        </div>
      ) : null}

      {entriesPending ? (
        <div className="border-border bg-card text-card-foreground overflow-hidden rounded-xl border shadow-sm">
          <div className="text-muted-foreground flex min-h-56 items-center justify-center gap-2 p-6 text-sm">
            <Loader2Icon className="size-4 animate-spin" />
            Loading stock ledger...
          </div>
        </div>
      ) : !hasAnyRows ? (
        <Empty className="bg-muted/10 rounded-xl border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>No gate passes found</EmptyTitle>
            <EmptyDescription>
              Try changing the date range or search query.
            </EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" onClick={onReset}>
            Reset filters
          </Button>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {sections.incoming.length > 0 ? (
            <StockLedgerTable
              title="Incoming gate passes"
              subtitle="Normal and internally transferred receipts for the selected date range."
              rows={sections.incoming}
              columns={incomingColumns}
              sizeColumns={sizeColumns}
              sectionMode="incoming"
              closingBalance={sections.incomingClosingBalance}
              columnVisibility={viewState.columnVisibility}
              columnOrder={viewState.columnOrder}
              columnFilters={viewState.columnFilters}
              globalFilter={viewState.globalFilter}
              grouping={activeGrouping}
            />
          ) : null}

          {sections.outgoing.length > 0 ? (
            <StockLedgerTable
              title="Outgoing gate passes"
              subtitle="Deliveries and internal transfers for the selected date range."
              rows={sections.outgoing}
              columns={outgoingColumns}
              sizeColumns={sizeColumns}
              sectionMode="outgoing"
              closingBalance={outgoingClosing}
              columnVisibility={viewState.columnVisibility}
              columnOrder={viewState.columnOrder}
              columnFilters={viewState.columnFilters}
              globalFilter={viewState.globalFilter}
              grouping={activeGrouping}
            />
          ) : null}
        </div>
      )}
    </div>
  )
}
