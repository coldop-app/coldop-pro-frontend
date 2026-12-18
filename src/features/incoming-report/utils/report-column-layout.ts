import { isSizeColumnId } from '@/features/incoming-report/utils/report-cell-text'

const INCOMING_REPORT_COLUMN_WIDTHS = {
  farmer: '14rem',
  address: '14rem',
  gatePassNo: '6.5rem',
  parchi: '8rem',
  date: '7.5rem',
  commodity: '8rem',
  variety: '8rem',
  type: '8rem',
  stockFilter: '7.5rem',
  marka: '7.5rem',
  totalBags: '5.5rem',
  status: '6.5rem',
  truckNumber: '7.5rem',
  totalWeight: '6.5rem',
  createdBy: '8rem',
  remarks: '12rem',
  sizeColumn: '8.5rem',
  default: '8rem',
} as const

export function getIncomingReportColumnWidth(columnId: string): string {
  if (isSizeColumnId(columnId)) {
    return INCOMING_REPORT_COLUMN_WIDTHS.sizeColumn
  }

  if (columnId in INCOMING_REPORT_COLUMN_WIDTHS) {
    return INCOMING_REPORT_COLUMN_WIDTHS[
      columnId as keyof typeof INCOMING_REPORT_COLUMN_WIDTHS
    ]
  }

  return INCOMING_REPORT_COLUMN_WIDTHS.default
}

export function getIncomingReportTableMinWidth(columnIds: string[]): string {
  const totalRem = columnIds.reduce((sum, columnId) => {
    const width = getIncomingReportColumnWidth(columnId)
    const value = Number.parseFloat(width)
    return sum + (Number.isFinite(value) ? value : 8)
  }, 0)

  return `${totalRem}rem`
}
