import { useMemo, useState } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  FilterIcon,
  Loader2Icon,
  RefreshCwIcon,
  SearchIcon,
  SheetIcon,
} from 'lucide-react'
import { DatePickerInput } from '@/components/date-picker'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { toDateKey } from '@/features/finances/shared/date-keys'
import { useStockTransfers } from '@/features/transfer-stock/hooks/use-stock-transfers'
import type { StockTransferSummary } from '@/features/transfer-stock/types'
import { ApiError } from '@/lib/api/client'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

type AppliedFilters = {
  fromDate?: string
  toDate?: string
  q?: string
}

function formatEntryDate(value: string) {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : `${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function markaFromLots(transfer: StockTransferSummary) {
  const marks = [
    ...new Set(
      transfer.lots
        .map((lot) => lot.lotNumber?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ]
  return marks.length > 0 ? marks.join(', ') : '—'
}

function SortIcon({ sorted }: { sorted: false | 'asc' | 'desc' }) {
  if (sorted === 'asc') return <ArrowUpIcon className="size-3.5 opacity-70" />
  if (sorted === 'desc') return <ArrowDownIcon className="size-3.5 opacity-70" />
  return <ArrowUpDownIcon className="text-muted-foreground size-3.5 opacity-50" />
}

export function TransferStockReportPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)

  const [draftFrom, setDraftFrom] = useState<Date | undefined>()
  const [draftTo, setDraftTo] = useState<Date | undefined>()
  const [draftSearch, setDraftSearch] = useState('')
  const [applied, setApplied] = useState<AppliedFilters>({})
  const [sorting, setSorting] = useState<SortingState>([{ id: 'entryDate', desc: true }])

  const query = useStockTransfers(organizationId, {
    limit: 50,
    fromDate: applied.fromDate,
    toDate: applied.toDate,
    q: applied.q,
  })

  const rows = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  )

  const hasDraftFilters = Boolean(draftFrom || draftTo || draftSearch.trim())
  const hasAppliedFilters = Boolean(applied.fromDate || applied.toDate || applied.q)
  const isRefreshing = query.isFetching && !query.isFetchingNextPage

  const columns = useMemo<ColumnDef<StockTransferSummary>[]>(
    () => [
      {
        id: 'serialNo',
        header: 'Serial No',
        cell: ({ row }) => (
          <span className="tabular-nums">{row.index + 1}</span>
        ),
        enableSorting: false,
      },
      {
        accessorKey: 'entryDate',
        header: 'Date',
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">
            {formatEntryDate(row.original.entryDate)}
          </span>
        ),
      },
      {
        id: 'variety',
        accessorFn: (row) => row.commodityLabel,
        header: 'Variety',
        cell: ({ row }) => row.original.commodityLabel || '—',
      },
      {
        accessorKey: 'fromFarmerName',
        header: 'From Name',
        cell: ({ row }) => (
          <span className="font-medium">{row.original.fromFarmerName}</span>
        ),
      },
      {
        accessorKey: 'fromAccountNumber',
        header: 'From Account',
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.fromAccountNumber}</span>
        ),
      },
      {
        accessorKey: 'toFarmerName',
        header: 'To Name',
        cell: ({ row }) => (
          <span className="font-medium">{row.original.toFarmerName}</span>
        ),
      },
      {
        accessorKey: 'toAccountNumber',
        header: 'To Account',
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.toAccountNumber}</span>
        ),
      },
      {
        accessorKey: 'outgoingGatePassNumber',
        header: 'Source GP No',
        cell: ({ row }) => (
          <span className="tabular-nums">
            {row.original.outgoingGatePassNumber.toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        id: 'customMarka',
        accessorFn: (row) => markaFromLots(row),
        header: 'Custom Marka',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{markaFromLots(row.original)}</span>
        ),
      },
      {
        id: 'truckNo',
        header: 'Truck No',
        cell: () => <span className="text-muted-foreground">—</span>,
        enableSorting: false,
      },
    ],
    [],
  )

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  function applyFilters() {
    const q = draftSearch.trim()
    setApplied({
      fromDate: draftFrom ? toDateKey(draftFrom) : undefined,
      toDate: draftTo ? toDateKey(draftTo) : undefined,
      q: q || undefined,
    })
  }

  function resetFilters() {
    setDraftFrom(undefined)
    setDraftTo(undefined)
    setDraftSearch('')
    setApplied({})
  }

  const countLabel =
    rows.length === 0
      ? 'No transfer gate passes'
      : query.hasNextPage
        ? `${rows.length}+ transfer gate passes`
        : `${rows.length} transfer gate pass${rows.length === 1 ? '' : 'es'}`

  return (
    <div className="flex flex-col gap-4">
      <section className="bg-card overflow-hidden rounded-xl ring-1 ring-foreground/5">
        <div className="flex flex-col gap-1 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0 space-y-1">
            <h1 className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
              Transfer stock report
            </h1>
            <p className="text-muted-foreground text-sm">{countLabel}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:items-end">
                <DatePickerInput
                  id="transfer-report-from"
                  label="From"
                  placeholder="Pick a date"
                  value={draftFrom}
                  onChange={setDraftFrom}
                  className="min-w-0 sm:w-44"
                />
                <DatePickerInput
                  id="transfer-report-to"
                  label="To"
                  placeholder="Pick a date"
                  value={draftTo}
                  onChange={setDraftTo}
                  className="min-w-0 sm:w-44"
                />
              </div>

              <div className="flex items-center gap-2 pb-0.5">
                <Button
                  type="button"
                  size="sm"
                  className="min-w-18"
                  disabled={!hasDraftFilters && !hasAppliedFilters}
                  onClick={applyFilters}
                >
                  Apply
                </Button>
                {hasDraftFilters || hasAppliedFilters ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={resetFilters}
                  >
                    Reset
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center xl:justify-end">
              <InputGroup className="w-full sm:max-w-xs">
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder="Search transfer stock report…"
                  inputMode="search"
                  aria-label="Search transfer stock report"
                  value={draftSearch}
                  onChange={(event) => setDraftSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') applyFilters()
                  }}
                />
              </InputGroup>

              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" disabled title="Coming soon">
                  <FilterIcon />
                  <span className="hidden sm:inline">View filters</span>
                </Button>
                <Button type="button" variant="outline" size="sm" disabled title="Coming soon">
                  <FileTextIcon />
                  PDF
                </Button>
                <Button type="button" variant="outline" size="sm" disabled title="Coming soon">
                  <EyeIcon />
                  Preview
                </Button>
                <Button type="button" size="sm" disabled title="Coming soon">
                  <SheetIcon className="sm:hidden" />
                  <DownloadIcon className="hidden sm:inline" />
                  Excel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Refresh"
                  disabled={!organizationId || isRefreshing}
                  onClick={() => void query.refetch()}
                >
                  <RefreshCwIcon className={cn(isRefreshing && 'animate-spin')} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-card overflow-hidden rounded-xl ring-1 ring-foreground/5">
        <div className="flex flex-col gap-1 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0 space-y-1">
            <h2 className="text-base font-semibold tracking-tight">Transfer stock gate passes</h2>
            <p className="text-muted-foreground text-sm">
              A simple table for the selected date range.
            </p>
          </div>
          <Badge variant="secondary" className="w-fit shrink-0 tabular-nums">
            {rows.length} row{rows.length === 1 ? '' : 's'}
          </Badge>
        </div>

        <div className="p-0">
          {!organizationId ? (
            <p className="text-muted-foreground px-4 py-12 text-center text-sm">
              Select a cold storage to see stock transfers.
            </p>
          ) : query.isPending && !query.isPlaceholderData ? (
            <div
              className="flex items-center justify-center gap-2 py-16"
              aria-busy="true"
              aria-label="Loading stock transfers"
            >
              <Loader2Icon className="text-muted-foreground size-5 animate-spin" />
              <span className="text-muted-foreground text-sm">Loading transfers…</span>
            </div>
          ) : query.isError ? (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <p role="alert" className="text-destructive text-sm">
                {query.error instanceof ApiError && query.error.message
                  ? query.error.message
                  : 'Could not load stock transfers.'}
              </p>
              <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                Try again
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-16 text-center">
              <p className="text-sm font-medium">No stock transfers yet</p>
              <p className="text-muted-foreground text-xs">
                Transfers created from the daybook will show up here.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-5xl">
                  <TableHeader className="bg-muted/40">
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id} className="hover:bg-transparent">
                        {headerGroup.headers.map((header) => {
                          const canSort = header.column.getCanSort()
                          const sorted = header.column.getIsSorted()
                          return (
                            <TableHead
                              key={header.id}
                              className="h-11 whitespace-nowrap px-3 text-xs font-semibold tracking-wide uppercase"
                            >
                              {header.isPlaceholder ? null : canSort ? (
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1.5"
                                  onClick={header.column.getToggleSortingHandler()}
                                >
                                  {flexRender(
                                    header.column.columnDef.header,
                                    header.getContext(),
                                  )}
                                  <SortIcon sorted={sorted} />
                                </button>
                              ) : (
                                flexRender(header.column.columnDef.header, header.getContext())
                              )}
                            </TableHead>
                          )
                        })}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="px-3 py-2.5 whitespace-nowrap">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {query.hasNextPage ? (
                <div className="flex justify-center border-t px-4 py-3">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={query.isFetchingNextPage}
                    onClick={() => void query.fetchNextPage()}
                  >
                    {query.isFetchingNextPage ? (
                      <Loader2Icon className="animate-spin" />
                    ) : null}
                    {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
    </div>
  )
}
