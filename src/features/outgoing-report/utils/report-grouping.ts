import type { GroupingState } from '@tanstack/react-table'

export const OUTGOING_REPORT_GROUP_COLUMN_IDS = {
  farmer: 'farmer',
  date: 'date',
  commodity: 'commodity',
  variety: 'variety',
  stockFilter: 'stockFilter',
  from: 'from',
  to: 'to',
  status: 'status',
} as const

export type OutgoingReportGroupColumnId =
  (typeof OUTGOING_REPORT_GROUP_COLUMN_IDS)[keyof typeof OUTGOING_REPORT_GROUP_COLUMN_IDS]

export function toggleOutgoingReportGrouping(
  grouping: GroupingState,
  columnId: OutgoingReportGroupColumnId,
): GroupingState {
  return grouping.includes(columnId)
    ? grouping.filter((id) => id !== columnId)
    : [...grouping, columnId]
}

export function isOutgoingReportGrouped(
  grouping: GroupingState,
  columnId: OutgoingReportGroupColumnId,
): boolean {
  return grouping.includes(columnId)
}
