import type {
  ColumnFiltersState,
  ColumnOrderState,
  GroupingState,
  VisibilityState,
} from '@tanstack/react-table'
import { getStoredStockLedgerColumnState } from '@/features/people/stock-ledger/utils/stock-ledger-column-preferences'
import {
  EMPTY_ADVANCED_FILTER,
  type AdvancedStockLedgerGlobalFilter,
} from '@/features/people/stock-ledger/utils/stock-ledger-filter-fns'

export type StockLedgerViewState = {
  columnFilters: ColumnFiltersState
  columnVisibility: VisibilityState
  columnOrder: ColumnOrderState
  grouping: GroupingState
  globalFilter: AdvancedStockLedgerGlobalFilter
}

export function createDefaultStockLedgerViewState(
  columnIds: string[] = [],
): StockLedgerViewState {
  const stored = getStoredStockLedgerColumnState(columnIds)

  return {
    columnFilters: [],
    columnVisibility: stored.columnVisibility,
    columnOrder: stored.columnOrder,
    grouping: [],
    globalFilter: { ...EMPTY_ADVANCED_FILTER },
  }
}
