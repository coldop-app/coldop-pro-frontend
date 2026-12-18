import type { GatePassStatus } from '@/features/incoming/types'
import type { OutgoingGatePassSummary } from '@/features/outgoing/types'

/** Query params accepted by `GET /outgoing-gate-passes/report` (without `organizationId`). */
export type OutgoingGatePassReportParams = {
  /** `YYYY-MM-DD` */
  fromDate?: string
  /** `YYYY-MM-DD` */
  toDate?: string
  status?: GatePassStatus
}

export type OutgoingGatePassReport = {
  outgoingGatePasses: OutgoingGatePassSummary[]
  totalBags: number
  count: number
}

/** `all` omits the status param from the API request. */
export type OutgoingReportStatusFilter = 'all' | GatePassStatus

/** Filters that drive the API request plus the client-side text search. */
export type OutgoingReportFilters = {
  fromDate?: string
  toDate?: string
  status: OutgoingReportStatusFilter
  q?: string
}

export const DEFAULT_OUTGOING_REPORT_FILTERS: OutgoingReportFilters = {
  status: 'all',
}

export const OUTGOING_REPORT_STATUS_OPTIONS: ReadonlyArray<{
  value: OutgoingReportStatusFilter
  label: string
}> = [
  { value: 'all', label: 'All' },
  { value: 'posted', label: 'Posted' },
  { value: 'voided', label: 'Voided' },
]
