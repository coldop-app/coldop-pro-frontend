import {
  EMPTY_VALUE,
  formatBags,
  formatReportDate,
  formatWeight,
  getCustomMarka,
  getRowIndex,
  getRowSizeQuantity,
  getRowTotalBags,
  getSourceGatePassNos,
  getTransferStockVariety,
  type SizeLocationLine,
  type TransferStockReportIndex,
} from '@/features/transfer-stock-report/utils/report-helpers'
import type { StockTransferSummary } from '@/features/transfer-stock/types'

export const SIZE_COLUMN_PREFIX = 'size:'

export function sizeColumnId(size: string): string {
  return `${SIZE_COLUMN_PREFIX}${size}`
}

export function isSizeColumnId(columnId: string): boolean {
  return columnId.startsWith(SIZE_COLUMN_PREFIX)
}

export function sizeFromColumnId(columnId: string): string {
  return columnId.slice(SIZE_COLUMN_PREFIX.length)
}

/** Header labels for the fixed (non-size) columns, in default table order. */
export const REPORT_COLUMN_LABELS = {
  serialNo: 'Serial No',
  date: 'Date',
  variety: 'Variety',
  fromName: 'From Name',
  fromAccount: 'From Account',
  fromAddress: 'From Address',
  fromMobile: 'From Mobile',
  toName: 'To Name',
  toAccount: 'To Account',
  toAddress: 'To Address',
  toMobile: 'To Mobile',
  sourceGatePassNos: 'Source GP No',
  marka: 'Custom Marka',
  truckNumber: 'Truck No',
  totalBags: 'Total bags',
  totalWeight: 'Weight (kg)',
  createdBy: 'Created by',
  remarks: 'Remarks',
} as const

/** Hidden by default so the first paint stays compact. */
export const DEFAULT_HIDDEN_REPORT_COLUMN_IDS = [
  'fromAddress',
  'fromMobile',
  'toAddress',
  'toMobile',
  'totalWeight',
] as const

export type FixedReportColumnId = keyof typeof REPORT_COLUMN_LABELS

export type ReportCellContext = {
  index: TransferStockReportIndex
  showLocation: boolean
}

type ReportCellRow = StockTransferSummary & { serialNo?: number }

/**
 * Raw (sortable / filterable) value for a column. Strings are `''` when blank,
 * numbers are numeric, and `undefined` marks a missing optional number.
 */
export function getReportColumnValue(
  row: ReportCellRow,
  columnId: string,
  context: Pick<ReportCellContext, 'index'>,
): string | number | undefined {
  if (isSizeColumnId(columnId)) {
    return getRowSizeQuantity(context.index, row, sizeFromColumnId(columnId))
  }

  switch (columnId as FixedReportColumnId) {
    case 'serialNo':
      return row.serialNo
    case 'date':
      return formatReportDate(row.entryDate)
    case 'variety':
      return getTransferStockVariety(row)
    case 'fromName':
      return row.fromFarmerName?.trim() ?? ''
    case 'fromAccount':
      return row.fromAccountNumber?.trim() ?? ''
    case 'fromAddress':
      return row.fromAddress?.trim() ?? ''
    case 'fromMobile':
      return row.fromPhone?.trim() ?? ''
    case 'toName':
      return row.toFarmerName?.trim() ?? ''
    case 'toAccount':
      return row.toAccountNumber?.trim() ?? ''
    case 'toAddress':
      return row.toAddress?.trim() ?? ''
    case 'toMobile':
      return row.toPhone?.trim() ?? ''
    case 'sourceGatePassNos':
      return getSourceGatePassNos(row)
    case 'marka':
      return getCustomMarka(row)
    case 'truckNumber':
      return row.truckNumber?.trim() ?? ''
    case 'totalBags':
      return getRowTotalBags(context.index, row)
    case 'totalWeight':
      return row.totalWeight ?? undefined
    case 'createdBy':
      return row.createdByName?.trim() ?? ''
    case 'remarks':
      return row.remarks?.trim() ?? ''
    default:
      return ''
  }
}

/** Display lines for one size's location / source gate pass breakdown. */
export function getSizeLocationLineTexts(line: SizeLocationLine): string[] {
  const lines: string[] = []
  if (line.locationLabel) lines.push(`(${line.locationLabel})`)
  if (line.sourceGatePassNumber != null) {
    lines.push(`GP ${line.sourceGatePassNumber.toLocaleString('en-IN')}`)
  }
  return lines
}

/** Plain-text cell value shared by the Excel, HTML preview and PDF exports. */
export function getReportExportText(
  row: ReportCellRow,
  columnId: string,
  context: ReportCellContext,
): string {
  if (isSizeColumnId(columnId)) {
    const size = sizeFromColumnId(columnId)
    const quantity = getRowSizeQuantity(context.index, row, size)
    if (quantity <= 0) return EMPTY_VALUE
    if (!context.showLocation) return formatBags(quantity)

    const lines = getRowIndex(context.index, row).sizeLocations.get(size) ?? []
    const detailLines = lines.flatMap(getSizeLocationLineTexts)
    if (detailLines.length === 0) return formatBags(quantity)
    return [formatBags(quantity), ...detailLines].join('\n')
  }

  switch (columnId as FixedReportColumnId) {
    case 'serialNo':
      return row.serialNo == null ? EMPTY_VALUE : String(row.serialNo)
    case 'totalBags':
      return formatBags(getRowTotalBags(context.index, row))
    case 'totalWeight':
      return formatWeight(row.totalWeight)
    default: {
      const value = getReportColumnValue(row, columnId, context)
      return value == null || value === '' ? EMPTY_VALUE : String(value)
    }
  }
}

export function getReportColumnLabel(columnId: string): string {
  if (isSizeColumnId(columnId)) return sizeFromColumnId(columnId)
  return (
    (REPORT_COLUMN_LABELS as Record<string, string>)[columnId] ?? columnId
  )
}
