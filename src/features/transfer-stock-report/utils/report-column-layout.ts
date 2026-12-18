import { isSizeColumnId } from '@/features/transfer-stock-report/utils/report-cell-text'

const TRANSFER_STOCK_REPORT_COLUMN_WIDTHS = {
  serialNo: '4.5rem',
  date: '7.5rem',
  variety: '8rem',
  fromName: '12rem',
  fromAccount: '6.5rem',
  fromAddress: '14rem',
  fromMobile: '8rem',
  toName: '12rem',
  toAccount: '6.5rem',
  toAddress: '14rem',
  toMobile: '8rem',
  sourceGatePassNos: '8rem',
  marka: '8rem',
  truckNumber: '7.5rem',
  totalBags: '5.5rem',
  totalWeight: '6.5rem',
  createdBy: '8rem',
  remarks: '12rem',
  sizeColumn: '8.5rem',
  default: '8rem',
} as const

export function getTransferStockReportColumnWidth(columnId: string): string {
  if (isSizeColumnId(columnId)) {
    return TRANSFER_STOCK_REPORT_COLUMN_WIDTHS.sizeColumn
  }

  if (columnId in TRANSFER_STOCK_REPORT_COLUMN_WIDTHS) {
    return TRANSFER_STOCK_REPORT_COLUMN_WIDTHS[
      columnId as keyof typeof TRANSFER_STOCK_REPORT_COLUMN_WIDTHS
    ]
  }

  return TRANSFER_STOCK_REPORT_COLUMN_WIDTHS.default
}

export function getTransferStockReportTableMinWidth(columnIds: string[]): string {
  const totalRem = columnIds.reduce((sum, columnId) => {
    const width = getTransferStockReportColumnWidth(columnId)
    const value = Number.parseFloat(width)
    return sum + (Number.isFinite(value) ? value : 8)
  }, 0)

  return `${totalRem}rem`
}
