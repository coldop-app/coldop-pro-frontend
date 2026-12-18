import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { getIncomingGatePassReport } from '@/features/incoming-report/api'
import type { IncomingGatePassReportParams } from '@/features/incoming-report/types'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'

/** Nested under the incoming gate-pass org key so create / edit / void invalidate the report. */
export function incomingGatePassReportQueryKey(
  organizationId: string,
  params: IncomingGatePassReportParams,
) {
  return [
    ...incomingGatePassesOrgQueryKey(organizationId),
    'report',
    params,
  ] as const
}

export function incomingGatePassReportQueryOptions(
  organizationId: string,
  params: IncomingGatePassReportParams,
) {
  return queryOptions({
    queryKey: incomingGatePassReportQueryKey(organizationId, params),
    queryFn: () => getIncomingGatePassReport(organizationId, params),
    staleTime: 30_000,
  })
}

/** Whole report for a date range + status (no pagination; the API caps the row count). */
export function useIncomingGatePassReport(
  organizationId: string | null,
  params: IncomingGatePassReportParams,
) {
  return useQuery({
    ...incomingGatePassReportQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  })
}
