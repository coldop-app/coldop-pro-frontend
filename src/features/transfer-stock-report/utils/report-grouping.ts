import type { GroupingState } from '@tanstack/react-table'

export const TRANSFER_STOCK_REPORT_GROUP_COLUMN_IDS = {
  date: 'date',
  variety: 'variety',
  fromName: 'fromName',
  toName: 'toName',
} as const

export type TransferStockReportGroupColumnId =
  (typeof TRANSFER_STOCK_REPORT_GROUP_COLUMN_IDS)[keyof typeof TRANSFER_STOCK_REPORT_GROUP_COLUMN_IDS]

export function toggleTransferStockReportGrouping(
  grouping: GroupingState,
  columnId: TransferStockReportGroupColumnId,
): GroupingState {
  return grouping.includes(columnId)
    ? grouping.filter((id) => id !== columnId)
    : [...grouping, columnId]
}

export function isTransferStockReportGrouped(
  grouping: GroupingState,
  columnId: TransferStockReportGroupColumnId,
): boolean {
  return grouping.includes(columnId)
}
