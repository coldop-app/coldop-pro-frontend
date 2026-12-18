import type { ColumnDef } from '@tanstack/react-table'
import {
  AggregatedSumCell,
  BlankAwareText,
  SizeCell,
} from '@/features/transfer-stock-report/utils/report-column-cells'
import {
  getReportColumnValue,
  REPORT_COLUMN_LABELS,
  sizeColumnId,
} from '@/features/transfer-stock-report/utils/report-cell-text'
import { selectedValuesFilterFn } from '@/features/transfer-stock-report/utils/report-filter-fns'
import {
  EMPTY_VALUE,
  formatBags,
  formatWeight,
  getCustomMarka,
  getSourceGatePassNos,
  getTransferStockVariety,
  type TransferStockReportIndex,
  type TransferStockReportRow,
} from '@/features/transfer-stock-report/utils/report-helpers'
import type { TransferStockReportColumnMeta } from '@/features/transfer-stock-report/utils/report-table-chrome'

export type TransferStockReportColumnOptions = {
  sizeColumns: string[]
  index: TransferStockReportIndex
  /** Adds the optional weight column (hidden by default). */
  showWeight: boolean
  showLocation: boolean
}

export function getTransferStockReportColumns({
  sizeColumns,
  index,
  showWeight,
  showLocation,
}: TransferStockReportColumnOptions): ColumnDef<TransferStockReportRow>[] {
  const ctx = { index }

  function textColumn(
    id: keyof typeof REPORT_COLUMN_LABELS,
    overrides: Partial<ColumnDef<TransferStockReportRow>> = {},
  ): ColumnDef<TransferStockReportRow> {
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
        ...(overrideMeta as TransferStockReportColumnMeta | undefined),
      },
      ...rest,
    } as ColumnDef<TransferStockReportRow>
  }

  const columns: ColumnDef<TransferStockReportRow>[] = [
    textColumn('serialNo', {
      meta: { numeric: true, filterLabel: REPORT_COLUMN_LABELS.serialNo },
      cell: ({ row }) => row.original.serialNo.toLocaleString('en-IN'),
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
    textColumn('variety', {
      enableGrouping: true,
      cell: ({ row }) => (
        <BlankAwareText value={getTransferStockVariety(row.original)} />
      ),
    }),
    textColumn('fromName', {
      enableGrouping: true,
      meta: {
        emphasize: true,
        wrap: true,
        filterLabel: REPORT_COLUMN_LABELS.fromName,
      },
      cell: ({ row }) => <BlankAwareText value={row.original.fromFarmerName} />,
    }),
    textColumn('fromAccount', {
      meta: { numeric: true, filterLabel: REPORT_COLUMN_LABELS.fromAccount },
      cell: ({ row }) => (
        <BlankAwareText value={row.original.fromAccountNumber} />
      ),
    }),
    textColumn('fromAddress', {
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.fromAddress },
      cell: ({ row }) => <BlankAwareText value={row.original.fromAddress} />,
    }),
    textColumn('fromMobile', {
      cell: ({ row }) => <BlankAwareText value={row.original.fromPhone} />,
    }),
    textColumn('toName', {
      enableGrouping: true,
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.toName },
      cell: ({ row }) => <BlankAwareText value={row.original.toFarmerName} />,
    }),
    textColumn('toAccount', {
      meta: { numeric: true, filterLabel: REPORT_COLUMN_LABELS.toAccount },
      cell: ({ row }) => <BlankAwareText value={row.original.toAccountNumber} />,
    }),
    textColumn('toAddress', {
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.toAddress },
      cell: ({ row }) => <BlankAwareText value={row.original.toAddress} />,
    }),
    textColumn('toMobile', {
      cell: ({ row }) => <BlankAwareText value={row.original.toPhone} />,
    }),
    textColumn('sourceGatePassNos', {
      meta: {
        wrap: true,
        filterLabel: REPORT_COLUMN_LABELS.sourceGatePassNos,
      },
      cell: ({ row }) => (
        <BlankAwareText value={getSourceGatePassNos(row.original)} />
      ),
    }),
    textColumn('marka', {
      meta: { wrap: true, filterLabel: REPORT_COLUMN_LABELS.marka },
      cell: ({ row }) => <BlankAwareText value={getCustomMarka(row.original)} />,
    }),
    textColumn('truckNumber', {
      cell: ({ row }) => <BlankAwareText value={row.original.truckNumber} />,
    }),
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
  ]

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
          row={row.original}
          size={size}
          index={index}
          showLocation={showLocation}
        />
      ),
    })
  }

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
