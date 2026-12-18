import type { TransferStockReportFilters } from '@/features/transfer-stock-report/types'
import {
  getReportColumnLabel,
  getReportExportText,
  isSizeColumnId,
  sizeFromColumnId,
} from '@/features/transfer-stock-report/utils/report-cell-text'
import {
  buildSizeFooterTotals,
  EMPTY_VALUE,
  formatBags,
  formatReportDate,
  formatWeight,
  getRowSizeQuantity,
  getRowTotalBags,
  sumTotalBags,
  sumTotalWeight,
  type TransferStockReportIndex,
  type TransferStockReportRow,
} from '@/features/transfer-stock-report/utils/report-helpers'

export type TransferStockReportExportColumnKind = 'text' | 'number' | 'size'

export type TransferStockReportExportColumn = {
  id: string
  label: string
  kind: TransferStockReportExportColumnKind
}

export type TransferStockReportExportCell = string | number

/** Data shared by the Excel, HTML preview and PDF exports. */
export type TransferStockReportExportData = {
  title: string
  columns: TransferStockReportExportColumn[]
  /** One entry per row, aligned with `columns`. Numbers are plain bag counts. */
  rows: TransferStockReportExportCell[][]
  /** Footer cells aligned with `columns`; blank strings for non-total columns. */
  totals: TransferStockReportExportCell[]
  rowCount: number
  totalBags: number
  filterSummary: string[]
  generatedAt: string
}

export type BuildTransferStockReportExportDataInput = {
  /** Rows after every filter, in the on-screen sort order. */
  rows: TransferStockReportRow[]
  index: TransferStockReportIndex
  /** Visible column ids in display order (the table's current view). */
  columnIds: string[]
  filters: TransferStockReportFilters
  showLocation: boolean
  /** Extra summary lines (column filters, advanced logic, grouping, ...). */
  extraFilterLines?: string[]
  generatedAt?: Date
}

const NUMERIC_COLUMN_IDS = new Set(['totalBags'])

function formatGeneratedAt(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date)
}

function getColumnKind(columnId: string): TransferStockReportExportColumnKind {
  if (isSizeColumnId(columnId)) return 'size'
  return NUMERIC_COLUMN_IDS.has(columnId) ? 'number' : 'text'
}

export function buildTransferStockReportFilterSummary(
  filters: TransferStockReportFilters,
  showLocation: boolean,
  extraLines: string[] = [],
): string[] {
  const lines: string[] = []
  if (filters.fromDate) lines.push(`From: ${formatReportDate(filters.fromDate)}`)
  if (filters.toDate) lines.push(`To: ${formatReportDate(filters.toDate)}`)
  if (filters.q) lines.push(`Search: ${filters.q}`)
  lines.push(
    `Show location: ${showLocation ? 'Yes' : 'No'}`,
    ...extraLines,
  )
  return lines
}

export function buildTransferStockReportExportData(
  input: BuildTransferStockReportExportDataInput,
): TransferStockReportExportData {
  const {
    rows,
    index,
    columnIds,
    filters,
    showLocation,
    extraFilterLines,
    generatedAt = new Date(),
  } = input

  const columns: TransferStockReportExportColumn[] = columnIds.map((id) => ({
    id,
    label: getReportColumnLabel(id),
    kind: getColumnKind(id),
  }))

  const context = { index, showLocation }
  const tableRows = rows.map((row) =>
    columns.map((column): TransferStockReportExportCell => {
      if (column.id === 'totalBags') return getRowTotalBags(index, row)
      if (column.kind === 'size' && !showLocation) {
        const quantity = getRowSizeQuantity(
          index,
          row,
          sizeFromColumnId(column.id),
        )
        return quantity > 0 ? quantity : EMPTY_VALUE
      }
      return getReportExportText(row, column.id, context)
    }),
  )

  const sizeIds = columnIds.filter(isSizeColumnId).map(sizeFromColumnId)
  const sizeTotals = buildSizeFooterTotals(rows, index, sizeIds)
  const totalBags = sumTotalBags(rows, index)
  const totalWeight = sumTotalWeight(rows)

  const labelColumnIndex = columns.findIndex(
    (column) =>
      column.kind === 'text' && column.id !== 'totalWeight',
  )

  const totals = columns.map((column, columnIndex): TransferStockReportExportCell => {
    if (column.kind === 'size') return sizeTotals[sizeFromColumnId(column.id)] ?? 0
    if (column.id === 'totalBags') return totalBags
    if (column.id === 'totalWeight') return formatWeight(totalWeight)
    if (columnIndex === labelColumnIndex) return 'Totals'
    return ''
  })

  return {
    title: 'Transfer stock report',
    columns,
    rows: tableRows,
    totals,
    rowCount: rows.length,
    totalBags,
    filterSummary: buildTransferStockReportFilterSummary(
      filters,
        showLocation,
      extraFilterLines,
    ),
    generatedAt: formatGeneratedAt(generatedAt),
  }
}

/** Display string for any export cell (numbers use en-IN grouping). */
export function formatExportCell(value: TransferStockReportExportCell): string {
  if (typeof value === 'number') return formatBags(value)
  return value === '' ? '' : value || EMPTY_VALUE
}

export type TransferStockReportPdfData = TransferStockReportExportData
