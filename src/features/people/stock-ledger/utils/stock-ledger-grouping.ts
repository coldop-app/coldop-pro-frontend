import type { GroupingState } from '@tanstack/react-table'

export const STOCK_LEDGER_GROUP_COLUMN_IDS = {
  variety: 'variety',
  stockFilter: 'stockFilter',
} as const

export type StockLedgerGroupColumnId =
  (typeof STOCK_LEDGER_GROUP_COLUMN_IDS)[keyof typeof STOCK_LEDGER_GROUP_COLUMN_IDS]

export function toggleStockLedgerGrouping(
  grouping: GroupingState,
  columnId: StockLedgerGroupColumnId,
): GroupingState {
  const index = grouping.indexOf(columnId)
  if (index >= 0) {
    return grouping.filter((id) => id !== columnId)
  }
  return [...grouping, columnId]
}

export function isStockLedgerGrouped(
  grouping: GroupingState,
  columnId: StockLedgerGroupColumnId,
): boolean {
  return grouping.includes(columnId)
}
