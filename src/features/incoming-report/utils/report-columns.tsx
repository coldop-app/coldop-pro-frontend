import type { ColumnDef } from '@tanstack/react-table'
import { Badge } from '@/components/ui/badge'
import {
  formatFarmerWithAccount,
  getReportColumnValue,
  REPORT_COLUMN_LABELS,
  sizeColumnId,
} from '@/features/incoming-report/utils/report-cell-text'
import { selectedValuesFilterFn } from '@/features/incoming-report/utils/report-filter-fns'
import {
  EMPTY_VALUE,
  formatBags,
  formatWeight,
  getRowIndex,
  type IncomingReportIndex,
} from '@/features/incoming-report/utils/report-helpers'
import type { IncomingReportColumnMeta } from '@/features/incoming-report/utils/report-table-chrome'
import type { IncomingGatePassSummary } from '@/features/incoming/types'

function AggregatedSumCell({ value }: { value: unknown }) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return <span className="text-muted-foreground">—</span>
  }
  return <span className="tabular-nums font-medium">{formatBags(numeric)}</span>
}

function BlankAwareText({ value }: { value: string | null | undefined }) {
  const text = value?.trim()
  return text ? <>{text}</> : <span className="text-muted-foreground">—</span>
}

function SizeCell({
  pass,
  size,
  index,
  showLocation,
}: {
  pass: IncomingGatePassSummary
  size: string
  index: IncomingReportIndex
  showLocation: boolean
}) {
  const rowIndex = getRowIndex(index, pass)
  const quantity = rowIndex.sizeTotals.get(size) ?? 0
  if (quantity <= 0) {
    return <span className="text-muted-foreground">—</span>
  }

  const lines = showLocation ? (rowIndex.sizeLocations.get(size) ?? []) : []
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

export type IncomingReportColumnOptions = {
  sizeColumns: string[]
  index: IncomingReportIndex
  showStockFilter: boolean
  showMarka: boolean
  showWeight: boolean
  showLocation: boolean
}

export function getIncomingReportColumns({
  sizeColumns,
  index,
  showStockFilter,
  showMarka,
  showWeight,
  showLocation,
}: IncomingReportColumnOptions): ColumnDef<IncomingGatePassSummary>[] {
  const ctx = { index }

  function textColumn(
    id: keyof typeof REPORT_COLUMN_LABELS,
    overrides: Partial<ColumnDef<IncomingGatePassSummary>> = {},
  ): ColumnDef<IncomingGatePassSummary> {
    const { meta: overrideMeta, ...rest } = overrides
    return {
      id,
      header: REPORT_COLUMN_LABELS[id],
      accessorFn: (row) => getReportColumnValue(row, id, ctx),
      filterFn: selectedValuesFilterFn,
      enableGrouping: false,
      aggregationFn: () => null,
      aggregatedCell: () => null,
      meta: {
        filterLabel: REPORT_COLUMN_LABELS[id],
        ...(overrideMeta as IncomingReportColumnMeta | undefined),
      },
      ...rest,
    } as ColumnDef<IncomingGatePassSummary>
  }

  const columns: ColumnDef<IncomingGatePassSummary>[] = [
    textColumn('farmer', {
      enableGrouping: true,
      meta: { emphasize: true, wrap: true, filterLabel: REPORT_COLUMN_LABELS.farmer },
      cell: ({ row }) =>
        formatFarmerWithAccount(
          row.original.farmerName,
          row.original.accountNumber,
        ),
    }),
    textColumn('address', {
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.address },
      cell: ({ row }) => <BlankAwareText value={row.original.farmerAddress} />,
    }),
    textColumn('gatePassNo', {
      meta: { numeric: true, filterLabel: REPORT_COLUMN_LABELS.gatePassNo },
      cell: ({ row }) => row.original.gatePassNumber.toLocaleString('en-IN'),
    }),
    textColumn('parchi', {
      cell: ({ row }) => (
        <BlankAwareText value={row.original.manualParchiNumber} />
      ),
    }),
    textColumn('date', {
      enableGrouping: true,
      meta: {
        mono: true,
        filterLabel: REPORT_COLUMN_LABELS.date,
        filterValueFormatter: (value) => String(value ?? ''),
      },
      sortingFn: (a, b) =>
        a.original.entryDate.localeCompare(b.original.entryDate),
      cell: ({ row }) =>
        getReportColumnValue(row.original, 'date', ctx) || EMPTY_VALUE,
    }),
    textColumn('commodity', {
      enableGrouping: true,
      cell: ({ row }) => <BlankAwareText value={row.original.commodityLabel} />,
    }),
    textColumn('variety', {
      enableGrouping: true,
      cell: ({ row }) => <BlankAwareText value={row.original.varietyLabel} />,
    }),
    textColumn('type', {
      enableGrouping: true,
      cell: ({ row }) =>
        row.original.isStockTransfer ? 'Incoming-transfer' : 'RECEIPT',
    }),
  ]

  if (showStockFilter) {
    columns.push(
      textColumn('stockFilter', {
        enableGrouping: true,
        cell: ({ row }) => (
          <BlankAwareText value={row.original.stockFilterLabel} />
        ),
      }),
    )
  }

  if (showMarka) {
    columns.push(
      textColumn('marka', {
        cell: ({ row }) => {
          const marka = getRowIndex(index, row.original).marka
          return marka === EMPTY_VALUE ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            marka
          )
        },
      }),
    )
  }

  columns.push(
    textColumn('totalBags', {
      meta: {
        align: 'right',
        groupStart: true,
        numeric: true,
        filterLabel: REPORT_COLUMN_LABELS.totalBags,
      },
      aggregationFn: 'sum',
      aggregatedCell: ({ getValue }) => <AggregatedSumCell value={getValue()} />,
      cell: ({ getValue }) => formatBags(Number(getValue() ?? 0)),
    }),
  )

  for (const size of sizeColumns) {
    columns.push({
      id: sizeColumnId(size),
      header: size,
      accessorFn: (row) => getReportColumnValue(row, sizeColumnId(size), ctx),
      filterFn: selectedValuesFilterFn,
      enableGrouping: false,
      aggregationFn: 'sum',
      aggregatedCell: ({ getValue }) => <AggregatedSumCell value={getValue()} />,
      meta: {
        align: 'right',
        filterLabel: size,
        groupStart: true,
        numeric: true,
      },
      cell: ({ row }) => (
        <SizeCell
          pass={row.original}
          size={size}
          index={index}
          showLocation={showLocation}
        />
      ),
    })
  }

  columns.push(
    textColumn('status', {
      enableGrouping: true,
      cell: ({ row }) =>
        row.original.status === 'voided' ? (
          <Badge variant="destructive">Voided</Badge>
        ) : (
          <Badge variant="secondary">Posted</Badge>
        ),
    }),
    textColumn('truckNumber', {
      cell: ({ row }) => <BlankAwareText value={row.original.truckNumber} />,
    }),
  )

  if (showWeight) {
    columns.push(
      textColumn('totalWeight', {
        meta: {
          align: 'right',
          numeric: true,
          filterLabel: REPORT_COLUMN_LABELS.totalWeight,
        },
        sortUndefined: 'last',
        aggregationFn: 'sum',
        aggregatedCell: ({ getValue }) => (
          <AggregatedSumCell value={getValue()} />
        ),
        cell: ({ row }) => formatWeight(row.original.totalWeight),
      }),
    )
  }

  columns.push(
    textColumn('createdBy', {
      cell: ({ row }) => <BlankAwareText value={row.original.createdByName} />,
    }),
    textColumn('remarks', {
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.remarks },
      cell: ({ row }) => <BlankAwareText value={row.original.remarks} />,
    }),
  )

  return columns
}
