import {
  OUTGOING_REPORT_STATUS_OPTIONS,
  type OutgoingReportFilters,
} from '@/features/outgoing-report/types'
import {
  getReportColumnLabel,
  getReportExportText,
  isSizeColumnId,
  sizeFromColumnId,
} from '@/features/outgoing-report/utils/report-cell-text'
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
  type OutgoingReportIndex,
} from '@/features/outgoing-report/utils/report-helpers'
import type { OutgoingReportTableRow } from '@/features/outgoing-report/utils/report-row-values'

export type OutgoingReportExportColumnKind = 'text' | 'number' | 'size'

export type OutgoingReportExportColumn = {
  id: string
  label: string
  kind: OutgoingReportExportColumnKind
}

export type OutgoingReportExportCell = string | number

/** Data shared by the Excel, HTML preview and PDF exports. */
export type OutgoingReportExportData = {
  title: string
  columns: OutgoingReportExportColumn[]
  /** One entry per row, aligned with `columns`. Numbers are plain bag counts. */
  rows: OutgoingReportExportCell[][]
  /** Footer cells aligned with `columns`; blank strings for non-total columns. */
  totals: OutgoingReportExportCell[]
  rowCount: number
  totalBags: number
  filterSummary: string[]
  generatedAt: string
}

export type BuildOutgoingReportExportDataInput = {
  /** Rows after every filter, in the on-screen sort order. */
  rows: OutgoingReportTableRow[]
  index: OutgoingReportIndex
  /** Visible column ids in display order (the table's current view). */
  columnIds: string[]
  filters: OutgoingReportFilters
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

function getColumnKind(columnId: string): OutgoingReportExportColumnKind {
  if (isSizeColumnId(columnId)) return 'size'
  return NUMERIC_COLUMN_IDS.has(columnId) ? 'number' : 'text'
}

export function buildOutgoingReportFilterSummary(
  filters: OutgoingReportFilters,
  showLocation: boolean,
  extraLines: string[] = [],
): string[] {
  const statusLabel =
    OUTGOING_REPORT_STATUS_OPTIONS.find(
      (option) => option.value === filters.status,
    )?.label ?? filters.status

  const lines: string[] = []
  if (filters.fromDate) lines.push(`From: ${formatReportDate(filters.fromDate)}`)
  if (filters.toDate) lines.push(`To: ${formatReportDate(filters.toDate)}`)
  lines.push(`Status: ${statusLabel}`)
  if (filters.q) lines.push(`Search: ${filters.q}`)
  lines.push(
    `Show location: ${showLocation ? 'Yes' : 'No'}`,
    ...extraLines,
  )
  return lines
}

export function buildOutgoingReportExportData(
  input: BuildOutgoingReportExportDataInput,
): OutgoingReportExportData {
  const {
    rows,
    index,
    columnIds,
    filters,
    showLocation,
    extraFilterLines,
    generatedAt = new Date(),
  } = input

  const columns: OutgoingReportExportColumn[] = columnIds.map((id) => ({
    id,
    label: getReportColumnLabel(id),
    kind: getColumnKind(id),
  }))

  const context = { index, showLocation }
  const tableRows = rows.map((pass) =>
    columns.map((column): OutgoingReportExportCell => {
      if (column.id === 'totalBags') return getRowTotalBags(index, pass)
      if (column.kind === 'size' && !showLocation) {
        const quantity = getRowSizeQuantity(
          index,
          pass,
          sizeFromColumnId(column.id),
        )
        return quantity > 0 ? quantity : EMPTY_VALUE
      }
      return getReportExportText(pass, column.id, context)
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

  const totals = columns.map((column, columnIndex): OutgoingReportExportCell => {
    if (column.kind === 'size') return sizeTotals[sizeFromColumnId(column.id)] ?? 0
    if (column.id === 'totalBags') return totalBags
    if (column.id === 'totalWeight') return formatWeight(totalWeight)
    if (columnIndex === labelColumnIndex) return 'Totals'
    return ''
  })

  return {
    title: 'Outgoing report',
    columns,
    rows: tableRows,
    totals,
    rowCount: rows.length,
    totalBags,
    filterSummary: buildOutgoingReportFilterSummary(
      filters,
        showLocation,
      extraFilterLines,
    ),
    generatedAt: formatGeneratedAt(generatedAt),
  }
}

/** Display string for any export cell (numbers use en-IN grouping). */
export function formatExportCell(value: OutgoingReportExportCell): string {
  if (typeof value === 'number') return formatBags(value)
  return value === '' ? '' : value || EMPTY_VALUE
}

export type OutgoingReportPdfData = OutgoingReportExportData
