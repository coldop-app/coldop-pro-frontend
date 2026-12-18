import {
  INCOMING_REPORT_QUANTITY_MODE_LABELS,
  INCOMING_REPORT_STATUS_OPTIONS,
  type IncomingReportFilters,
  type IncomingReportQuantityMode,
} from '@/features/incoming-report/types'
import {
  getReportColumnLabel,
  getReportExportText,
  isSizeColumnId,
  sizeFromColumnId,
} from '@/features/incoming-report/utils/report-cell-text'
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
  type IncomingReportIndex,
} from '@/features/incoming-report/utils/report-helpers'
import type { IncomingGatePassSummary } from '@/features/incoming/types'

export type IncomingReportExportColumnKind = 'text' | 'number' | 'size'

export type IncomingReportExportColumn = {
  id: string
  label: string
  kind: IncomingReportExportColumnKind
}

export type IncomingReportExportCell = string | number

/** Data shared by the Excel, HTML preview and PDF exports. */
export type IncomingReportExportData = {
  title: string
  columns: IncomingReportExportColumn[]
  /** One entry per row, aligned with `columns`. Numbers are plain bag counts. */
  rows: IncomingReportExportCell[][]
  /** Footer cells aligned with `columns`; blank strings for non-total columns. */
  totals: IncomingReportExportCell[]
  rowCount: number
  quantityMode: IncomingReportQuantityMode
  quantityModeLabel: string
  totalBags: number
  filterSummary: string[]
  generatedAt: string
}

export type BuildIncomingReportExportDataInput = {
  /** Rows after every filter, in the on-screen sort order. */
  rows: IncomingGatePassSummary[]
  index: IncomingReportIndex
  /** Visible column ids in display order (the table's current view). */
  columnIds: string[]
  filters: IncomingReportFilters
  quantityMode: IncomingReportQuantityMode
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

function getColumnKind(columnId: string): IncomingReportExportColumnKind {
  if (isSizeColumnId(columnId)) return 'size'
  return NUMERIC_COLUMN_IDS.has(columnId) ? 'number' : 'text'
}

export function buildIncomingReportFilterSummary(
  filters: IncomingReportFilters,
  quantityMode: IncomingReportQuantityMode,
  showLocation: boolean,
  extraLines: string[] = [],
): string[] {
  const statusLabel =
    INCOMING_REPORT_STATUS_OPTIONS.find(
      (option) => option.value === filters.status,
    )?.label ?? filters.status

  const lines: string[] = []
  if (filters.fromDate) lines.push(`From: ${formatReportDate(filters.fromDate)}`)
  if (filters.toDate) lines.push(`To: ${formatReportDate(filters.toDate)}`)
  lines.push(`Status: ${statusLabel}`)
  if (filters.q) lines.push(`Search: ${filters.q}`)
  lines.push(
    `Quantities: ${INCOMING_REPORT_QUANTITY_MODE_LABELS[quantityMode]}`,
    `Show location: ${showLocation ? 'Yes' : 'No'}`,
    ...extraLines,
  )
  return lines
}

export function buildIncomingReportExportData(
  input: BuildIncomingReportExportDataInput,
): IncomingReportExportData {
  const {
    rows,
    index,
    columnIds,
    filters,
    quantityMode,
    showLocation,
    extraFilterLines,
    generatedAt = new Date(),
  } = input

  const columns: IncomingReportExportColumn[] = columnIds.map((id) => ({
    id,
    label: getReportColumnLabel(id),
    kind: getColumnKind(id),
  }))

  const context = { index, quantityMode, showLocation }
  const tableRows = rows.map((pass) =>
    columns.map((column): IncomingReportExportCell => {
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

  const totals = columns.map((column, columnIndex): IncomingReportExportCell => {
    if (column.kind === 'size') return sizeTotals[sizeFromColumnId(column.id)] ?? 0
    if (column.id === 'totalBags') return totalBags
    if (column.id === 'totalWeight') return formatWeight(totalWeight)
    if (columnIndex === labelColumnIndex) return 'Totals'
    return ''
  })

  return {
    title: 'Incoming Gate Pass Report',
    columns,
    rows: tableRows,
    totals,
    rowCount: rows.length,
    quantityMode,
    quantityModeLabel: INCOMING_REPORT_QUANTITY_MODE_LABELS[quantityMode],
    totalBags,
    filterSummary: buildIncomingReportFilterSummary(
      filters,
      quantityMode,
      showLocation,
      extraFilterLines,
    ),
    generatedAt: formatGeneratedAt(generatedAt),
  }
}

/** Display string for any export cell (numbers use en-IN grouping). */
export function formatExportCell(value: IncomingReportExportCell): string {
  if (typeof value === 'number') return formatBags(value)
  return value === '' ? '' : value || EMPTY_VALUE
}

export type IncomingReportPdfData = IncomingReportExportData
