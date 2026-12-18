import type {
  ColumnFiltersState,
  ColumnOrderState,
  GroupingState,
  SortingState,
  VisibilityState,
} from '@tanstack/react-table'
import { DEFAULT_HIDDEN_REPORT_COLUMN_IDS } from '@/features/outgoing-report/utils/report-cell-text'
import { getStoredOutgoingReportColumnState } from '@/features/outgoing-report/utils/report-column-preferences'
import {
  EMPTY_ADVANCED_FILTER,
  type AdvancedReportGlobalFilter,
} from '@/features/outgoing-report/utils/report-filter-fns'

export type OutgoingReportViewState = {
  columnFilters: ColumnFiltersState
  columnVisibility: VisibilityState
  columnOrder: ColumnOrderState
  grouping: GroupingState
  sorting: SortingState
  globalFilter: AdvancedReportGlobalFilter
}

function defaultColumnVisibility(columnIds: string[]): VisibilityState {
  const columnIdSet = new Set(columnIds)
  const visibility: VisibilityState = {}
  for (const columnId of DEFAULT_HIDDEN_REPORT_COLUMN_IDS) {
    if (columnIdSet.has(columnId)) visibility[columnId] = false
  }
  return visibility
}

export function createDefaultOutgoingReportViewState(
  columnIds: string[] = [],
): OutgoingReportViewState {
  const stored = getStoredOutgoingReportColumnState(columnIds)
  const hasStoredVisibility = Object.keys(stored.columnVisibility).length > 0

  return {
    columnFilters: [],
    columnVisibility: hasStoredVisibility
      ? stored.columnVisibility
      : defaultColumnVisibility(columnIds),
    columnOrder: stored.columnOrder,
    grouping: [],
    sorting: [],
    globalFilter: { ...EMPTY_ADVANCED_FILTER },
  }
}
