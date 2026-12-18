import type { ColumnDef } from '@tanstack/react-table'
import { Badge } from '@/components/ui/badge'
import {
  formatFarmerWithAccount,
  getReportColumnValue,
  REPORT_COLUMN_LABELS,
  sizeColumnId,
} from '@/features/outgoing-report/utils/report-cell-text'
import { selectedValuesFilterFn } from '@/features/outgoing-report/utils/report-filter-fns'
import {
  EMPTY_VALUE,
  formatBags,
  formatWeight,
  getOutgoingReportVariety,
  getRowIndex,
  type OutgoingReportIndex,
} from '@/features/outgoing-report/utils/report-helpers'
import type { OutgoingReportColumnMeta } from '@/features/outgoing-report/utils/report-table-chrome'
import type { OutgoingReportTableRow } from '@/features/outgoing-report/utils/report-row-values'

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
  pass: OutgoingReportTableRow
  size: string
  index: OutgoingReportIndex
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

export type OutgoingReportColumnOptions = {
  sizeColumns: string[]
  index: OutgoingReportIndex
  showStockFilter: boolean
  showWeight: boolean
  showLocation: boolean
}

export function getOutgoingReportColumns({
  sizeColumns,
  index,
  showStockFilter,
  showWeight,
  showLocation,
}: OutgoingReportColumnOptions): ColumnDef<OutgoingReportTableRow>[] {
  const ctx = { index }

  function textColumn(
    id: keyof typeof REPORT_COLUMN_LABELS,
    overrides: Partial<ColumnDef<OutgoingReportTableRow>> = {},
  ): ColumnDef<OutgoingReportTableRow> {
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
        ...(overrideMeta as OutgoingReportColumnMeta | undefined),
      },
      ...rest,
    } as ColumnDef<OutgoingReportTableRow>
  }

  const columns: ColumnDef<OutgoingReportTableRow>[] = [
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
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span>#{row.original.gatePassNumber.toLocaleString('en-IN')}</span>
          {row.original.status === 'voided' ? (
            <Badge variant="destructive">Voided</Badge>
          ) : null}
          {row.original.isStockTransfer ? (
            <Badge variant="secondary">Transfer</Badge>
          ) : null}
        </div>
      ),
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
      cell: ({ row }) => (
        <BlankAwareText value={getOutgoingReportVariety(row.original)} />
      ),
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

  columns.push(
    textColumn('from', {
      enableGrouping: true,
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.from },
      cell: ({ row }) => <BlankAwareText value={row.original.fromLocation} />,
    }),
    textColumn('to', {
      enableGrouping: true,
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.to },
      cell: ({ row }) => <BlankAwareText value={row.original.toLocation} />,
    }),
    textColumn('truckNumber', {
      cell: ({ row }) => <BlankAwareText value={row.original.truckNumber} />,
    }),
  )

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
