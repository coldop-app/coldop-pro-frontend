import type { GroupingState } from '@tanstack/react-table'

export const INCOMING_REPORT_GROUP_COLUMN_IDS = {
  farmer: 'farmer',
  variety: 'variety',
  stockFilter: 'stockFilter',
} as const

export type IncomingReportGroupColumnId =
  (typeof INCOMING_REPORT_GROUP_COLUMN_IDS)[keyof typeof INCOMING_REPORT_GROUP_COLUMN_IDS]

export function toggleIncomingReportGrouping(
  grouping: GroupingState,
  columnId: IncomingReportGroupColumnId,
): GroupingState {
  return grouping.includes(columnId)
    ? grouping.filter((id) => id !== columnId)
    : [...grouping, columnId]
}

export function isIncomingReportGrouped(
  grouping: GroupingState,
  columnId: IncomingReportGroupColumnId,
): boolean {
  return grouping.includes(columnId)
}
