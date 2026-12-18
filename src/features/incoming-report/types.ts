import type {
  GatePassStatus,
  IncomingGatePassSummary,
} from '@/features/incoming/types'

/** Query params accepted by `GET /incoming-gate-passes/report` (without `organizationId`). */
export type IncomingGatePassReportParams = {
  /** `YYYY-MM-DD` */
  fromDate?: string
  /** `YYYY-MM-DD` */
  toDate?: string
  status?: GatePassStatus
}

export type IncomingGatePassReport = {
  incomingGatePasses: IncomingGatePassSummary[]
  initialTotal: number
  currentTotal: number
  count: number
}

/** `all` omits the status param from the API request. */
export type IncomingReportStatusFilter = 'all' | GatePassStatus

export type IncomingReportQuantityMode = 'current' | 'initial'

/** Filters that drive the API request plus the client-side text search. */
export type IncomingReportFilters = {
  fromDate?: string
  toDate?: string
  status: IncomingReportStatusFilter
  q?: string
}

export const DEFAULT_INCOMING_REPORT_FILTERS: IncomingReportFilters = {
  status: 'all',
}

export const INCOMING_REPORT_STATUS_OPTIONS: ReadonlyArray<{
  value: IncomingReportStatusFilter
  label: string
}> = [
  { value: 'all', label: 'All' },
  { value: 'posted', label: 'Posted' },
  { value: 'voided', label: 'Voided' },
]

export const INCOMING_REPORT_QUANTITY_MODE_LABELS: Record<
  IncomingReportQuantityMode,
  string
> = {
  current: 'Current',
  initial: 'Initial',
}
