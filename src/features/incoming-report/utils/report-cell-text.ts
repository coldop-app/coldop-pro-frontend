import type { IncomingReportQuantityMode } from '@/features/incoming-report/types'
import {
  EMPTY_VALUE,
  formatBags,
  formatReportDate,
  formatWeight,
  getPassStatusLabel,
  getPassTypeLabel,
  getRowIndex,
  getRowSizeQuantity,
  getRowTotalBags,
  type IncomingReportIndex,
} from '@/features/incoming-report/utils/report-helpers'
import type { IncomingGatePassSummary } from '@/features/incoming/types'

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
  farmer: 'Name',
  address: 'Address',
  gatePassNo: 'Gate Pass No',
  parchi: 'Manual Parchi No',
  date: 'Date',
  commodity: 'Commodity',
  variety: 'Variety',
  type: 'Type',
  stockFilter: 'Stock filter',
  marka: 'Custom marka',
  totalBags: 'Total bags',
  status: 'Status',
  truckNumber: 'Truck No',
  totalWeight: 'Weight (kg)',
  createdBy: 'Created by',
  remarks: 'Remarks',
} as const

/** Display name with account number, e.g. `Ramesh (#42)`. */
export function formatFarmerWithAccount(
  farmerName: string,
  accountNumber: string | number | null | undefined,
): string {
  const name = farmerName.trim()
  const account = String(accountNumber ?? '').trim()
  if (!account) return name
  return name ? `${name} (#${account})` : `(#${account})`
}

/** Hidden by default so the first paint matches the features report column set. */
export const DEFAULT_HIDDEN_REPORT_COLUMN_IDS = [
  'commodity',
  'status',
  'truckNumber',
  'totalWeight',
] as const

export type FixedReportColumnId = keyof typeof REPORT_COLUMN_LABELS

export type ReportCellContext = {
  index: IncomingReportIndex
  quantityMode: IncomingReportQuantityMode
  showLocation: boolean
}

/**
 * Raw (sortable / filterable) value for a column. Strings are `''` when blank,
 * numbers are numeric, and `undefined` marks a missing optional number.
 */
export function getReportColumnValue(
  pass: IncomingGatePassSummary,
  columnId: string,
  context: Pick<ReportCellContext, 'index'>,
): string | number | undefined {
  if (isSizeColumnId(columnId)) {
    return getRowSizeQuantity(context.index, pass, sizeFromColumnId(columnId))
  }

  switch (columnId as FixedReportColumnId) {
    case 'farmer':
      return pass.farmerName
    case 'address':
      return pass.farmerAddress?.trim() ?? ''
    case 'gatePassNo':
      return pass.gatePassNumber
    case 'parchi':
      return pass.manualParchiNumber?.trim() ?? ''
    case 'date':
      return formatReportDate(pass.entryDate)
    case 'commodity':
      return pass.commodityLabel?.trim() ?? ''
    case 'variety':
      return pass.varietyLabel?.trim() ?? ''
    case 'type':
      return getPassTypeLabel(pass)
    case 'stockFilter':
      return pass.stockFilterLabel?.trim() ?? ''
    case 'marka': {
      const marka = getRowIndex(context.index, pass).marka
      return marka === EMPTY_VALUE ? '' : marka
    }
    case 'totalBags':
      return getRowTotalBags(context.index, pass)
    case 'status':
      return getPassStatusLabel(pass)
    case 'truckNumber':
      return pass.truckNumber?.trim() ?? ''
    case 'totalWeight':
      return pass.totalWeight ?? undefined
    case 'createdBy':
      return pass.createdByName?.trim() ?? ''
    case 'remarks':
      return pass.remarks?.trim() ?? ''
    default:
      return ''
  }
}

/** Plain-text cell value shared by the Excel, HTML preview and PDF exports. */
export function getReportExportText(
  pass: IncomingGatePassSummary,
  columnId: string,
  context: ReportCellContext,
): string {
  if (isSizeColumnId(columnId)) {
    const size = sizeFromColumnId(columnId)
    const quantity = getRowSizeQuantity(context.index, pass, size)
    if (quantity <= 0) return EMPTY_VALUE
    if (!context.showLocation) return formatBags(quantity)

    const lines = getRowIndex(context.index, pass).sizeLocations.get(size) ?? []
    if (lines.length === 0) return formatBags(quantity)
    return [
      formatBags(quantity),
      ...lines.map(
        (line) => `(${line.locationLabel})`,
      ),
    ].join('\n')
  }

  switch (columnId as FixedReportColumnId) {
    case 'farmer':
      return formatFarmerWithAccount(pass.farmerName, pass.accountNumber)
    case 'gatePassNo':
      return `#${pass.gatePassNumber.toLocaleString('en-IN')}`
    case 'totalBags':
      return formatBags(getRowTotalBags(context.index, pass))
    case 'totalWeight':
      return formatWeight(pass.totalWeight)
    default: {
      const value = getReportColumnValue(pass, columnId, context)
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
