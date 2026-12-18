import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { getOutgoingGatePassReport } from '@/features/outgoing-report/api'
import type { OutgoingGatePassReportParams } from '@/features/outgoing-report/types'
import { outgoingGatePassesOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-passes'

/** Nested under the outgoing gate-pass org key so create / edit / void invalidate the report. */
export function outgoingGatePassReportQueryKey(
  organizationId: string,
  params: OutgoingGatePassReportParams,
) {
  return [
    ...outgoingGatePassesOrgQueryKey(organizationId),
    'report',
    params,
  ] as const
}

export function outgoingGatePassReportQueryOptions(
  organizationId: string,
  params: OutgoingGatePassReportParams,
) {
  return queryOptions({
    queryKey: outgoingGatePassReportQueryKey(organizationId, params),
    queryFn: () => getOutgoingGatePassReport(organizationId, params),
    staleTime: 30_000,
  })
}

/** Whole report for a date range + status (no pagination; the API caps the row count). */
export function useOutgoingGatePassReport(
  organizationId: string | null,
  params: OutgoingGatePassReportParams,
) {
  return useQuery({
    ...outgoingGatePassReportQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  })
}
