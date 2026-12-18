import type { ColumnDef } from '@tanstack/react-table'
import { Badge } from '@/components/ui/badge'
import type { DaybookItem } from '@/features/daybook/types'
import {
  getStockLedgerRowBagTotal,
  getStockLedgerRowSizeQuantity,
  type StockLedgerTableRow,
} from '@/features/people/stock-ledger/utils/build-stock-ledger-rows'
import {
  getGatePassMarka,
  getGatePassSizeQuantityLines,
  getGatePassStockFilter,
  getGatePassVariety,
  getOutgoingSizeQuantityLinesForVariety,
  getOutgoingVarietyBreakdown,
} from '@/features/people/stock-ledger/utils/gate-pass-table-helpers'
import { selectedValuesFilterFn } from '@/features/people/stock-ledger/utils/stock-ledger-filter-fns'

const bagFormatter = new Intl.NumberFormat('en-IN')

function AggregatedSumCell({ value }: { value: unknown }) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return <span className="text-muted-foreground">—</span>
  }
  return (
    <span className="tabular-nums font-medium">{formatBags(numeric)}</span>
  )
}

function formatEntryDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatBags(value: number) {
  return bagFormatter.format(value)
}

function SizeCell({
  row,
  size,
  showLocation,
}: {
  row: StockLedgerTableRow
  size: string
  showLocation: boolean
}) {
  const quantity = getStockLedgerRowSizeQuantity(row, size)
  if (quantity <= 0) {
    return <span className="text-muted-foreground">—</span>
  }

  if (row.kind === 'opening-balance' || !row.entry || !showLocation) {
    return <span className="tabular-nums font-medium">{formatBags(quantity)}</span>
  }

  const lines =
    row.varietySlice && row.entry.kind === 'outgoing'
      ? getOutgoingSizeQuantityLinesForVariety(row.entry, size, row.varietySlice)
      : getGatePassSizeQuantityLines(row.entry, size)

  if (lines.length === 0) {
    return <span className="tabular-nums font-medium">{formatBags(quantity)}</span>
  }

  return (
    <div className="space-y-0.5">
      <span className="tabular-nums font-medium">{formatBags(quantity)}</span>
      {lines.map((line) => (
        <p
          key={`${line.locationLabel}-${line.quantity}`}
          className="text-muted-foreground text-[11px] leading-tight"
        >
          ({line.locationLabel})
        </p>
      ))}
    </div>
  )
}

function VarietyCell({ row }: { row: StockLedgerTableRow }) {
  if (row.kind === 'opening-balance') {
    return <span className="text-muted-foreground">—</span>
  }
  if (!row.entry) return '—'

  if (row.varietySlice) {
    return <span className="font-medium">{row.varietySlice}</span>
  }

  if (row.entry.kind === 'outgoing') {
    const breakdown = getOutgoingVarietyBreakdown(row.entry)
    if (breakdown.length > 1) {
      return (
        <div className="space-y-0.5">
          {breakdown.map((line) => (
            <p key={line.variety} className="text-sm leading-tight">
              {line.variety}{' '}
              <span className="text-muted-foreground tabular-nums">
                ({formatBags(line.quantity)})
              </span>
            </p>
          ))}
        </div>
      )
    }
  }

  return getGatePassVariety(row.entry)
}

export type StockLedgerColumnOptions = {
  sizeColumns: string[]
  showStockFilter: boolean
  showMarka: boolean
  showLocation: boolean
  sectionMode: 'incoming' | 'outgoing'
}

export function getStockLedgerColumns({
  sizeColumns,
  showStockFilter,
  showMarka,
  showLocation,
  sectionMode,
}: StockLedgerColumnOptions): ColumnDef<StockLedgerTableRow>[] {
  const columns: ColumnDef<StockLedgerTableRow>[] = [
    {
      id: 'date',
      header: 'Date',
      accessorFn: (row) => row.entry?.entryDate ?? '',
      filterFn: selectedValuesFilterFn,
      enableGrouping: true,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { filterLabel: 'Date' },
      cell: ({ row }) => {
        if (row.original.kind === 'opening-balance') {
          return (
            <span className="text-primary font-semibold">Opening Balance</span>
          )
        }
        return (
          <span className="whitespace-nowrap tabular-nums">
            {formatEntryDate(row.original.entry?.entryDate ?? '')}
          </span>
        )
      },
    },
    {
      id: 'gatePass',
      header: 'Gate Pass No',
      accessorFn: (row) => row.entry?.gatePassNumber ?? 0,
      filterFn: selectedValuesFilterFn,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { mono: true, numeric: true, filterLabel: 'Gate pass number' },
      cell: ({ row }) => {
        if (row.original.kind === 'opening-balance') {
          return <span className="text-muted-foreground">—</span>
        }
        const entry = row.original.entry
        if (!entry) return '—'
        return (
          <span className="inline-flex items-center gap-1.5 tabular-nums font-medium">
            #{entry.gatePassNumber.toLocaleString('en-IN')}
            {entry.isStockTransfer ? (
              <Badge variant="secondary" className="font-normal">
                Transfer
              </Badge>
            ) : null}
          </span>
        )
      },
    },
    {
      id: 'manualParchi',
      header: 'Manual Parchi',
      accessorFn: (row) => row.entry?.manualParchiNumber ?? '',
      filterFn: selectedValuesFilterFn,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: {
        mono: true,
        compact: true,
        numeric: true,
        filterLabel: 'Manual parchi number',
      },
      cell: ({ row }) =>
        row.original.entry?.manualParchiNumber?.trim() || '—',
    },
    {
      id: 'variety',
      header: 'Variety',
      accessorFn: (row) => {
        if (row.kind === 'opening-balance') return 'Opening balance'
        if (row.varietySlice) return row.varietySlice
        if (!row.entry) return ''
        return getGatePassVariety(row.entry)
      },
      filterFn: selectedValuesFilterFn,
      enableGrouping: true,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { groupable: true, wrap: true, filterLabel: 'Variety' },
      cell: ({ row }) => <VarietyCell row={row.original} />,
    },
  ]

  if (showStockFilter) {
    columns.push({
      id: 'stockFilter',
      header: 'Filter',
      accessorFn: (row) => {
        if (row.kind === 'opening-balance' || !row.entry) return ''
        return getGatePassStockFilter(row.entry)
      },
      filterFn: selectedValuesFilterFn,
      enableGrouping: true,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { groupable: true, filterLabel: 'Stock filter' },
      cell: ({ row }) => {
        if (row.original.kind === 'opening-balance' || !row.original.entry) {
          return '—'
        }
        return getGatePassStockFilter(row.original.entry)
      },
    })
  }

  if (showMarka) {
    columns.push({
      id: 'marka',
      header: 'Marka',
      accessorFn: (row) => {
        if (row.kind === 'opening-balance' || !row.entry) return ''
        return getGatePassMarka(row.entry)
      },
      filterFn: selectedValuesFilterFn,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { compact: true, filterLabel: 'Marka' },
      cell: ({ row }) => {
        if (row.original.kind === 'opening-balance' || !row.original.entry) {
          return '—'
        }
        return getGatePassMarka(row.original.entry)
      },
    })
  }

  sizeColumns.forEach((size, index) => {
    columns.push({
      id: `size:${size}`,
      header: size,
      accessorFn: (row) => getStockLedgerRowSizeQuantity(row, size),
      filterFn: selectedValuesFilterFn,
      aggregationFn: 'sum',
      aggregatedCell: ({ getValue }) => <AggregatedSumCell value={getValue()} />,
      meta: {
        align: 'right',
        numeric: true,
        groupStart: index === 0,
        filterLabel: size,
      },
      cell: ({ row }) => (
        <SizeCell
          row={row.original}
          size={size}
          showLocation={showLocation}
        />
      ),
    })
  })

  columns.push(
    {
      id: 'rowBags',
      header: 'Total Bags',
      accessorFn: (row) => getStockLedgerRowBagTotal(row),
      filterFn: selectedValuesFilterFn,
      aggregationFn: 'sum',
      aggregatedCell: ({ getValue }) => <AggregatedSumCell value={getValue()} />,
      meta: { align: 'right', numeric: true, filterLabel: 'Total bags' },
      cell: ({ row }) => {
        const total = getStockLedgerRowBagTotal(row.original)
        if (row.original.kind === 'opening-balance') {
          return (
            <span className="tabular-nums font-semibold">
              {formatBags(total)}
            </span>
          )
        }
        const prefix = sectionMode === 'incoming' ? '+' : '−'
        return (
          <span className="tabular-nums font-medium">
            {prefix}
            {formatBags(row.original.rowBags)}
          </span>
        )
      },
    },
    {
      id: 'runningTotal',
      header: 'Cumulative Total',
      accessorFn: (row) => row.runningTotal,
      filterFn: selectedValuesFilterFn,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { align: 'right', numeric: true, filterLabel: 'Cumulative total' },
      cell: ({ row }) => (
        <span className="tabular-nums font-semibold">
          {formatBags(row.original.runningTotal)}
        </span>
      ),
    },
    {
      id: 'remarks',
      header: 'Remarks',
      accessorFn: (row) => {
        if (row.kind === 'opening-balance' || !row.entry) return ''
        return row.entry.remarks?.trim() ?? ''
      },
      filterFn: selectedValuesFilterFn,
      enableGrouping: true,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: { wrap: true, filterLabel: 'Remarks' },
      cell: ({ row }) => {
        if (row.original.kind === 'opening-balance') return '—'
        return row.original.entry?.remarks?.trim() || '—'
      },
    },
  )

  return columns
}

export function collectLedgerEntries(
  rows: StockLedgerTableRow[],
): DaybookItem[] {
  return rows
    .filter((row) => row.kind === 'gate-pass' && row.entry)
    .map((row) => row.entry!)
}
