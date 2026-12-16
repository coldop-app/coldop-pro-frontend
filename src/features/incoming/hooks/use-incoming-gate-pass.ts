import { queryOptions, useQuery } from '@tanstack/react-query'
import { getIncomingGatePass } from '@/features/incoming/api'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'

export function incomingGatePassQueryKey(organizationId: string, gatePassId: string) {
  return [...incomingGatePassesOrgQueryKey(organizationId), 'detail', gatePassId] as const
}

export function incomingGatePassQueryOptions(organizationId: string, gatePassId: string) {
  return queryOptions({
    queryKey: incomingGatePassQueryKey(organizationId, gatePassId),
    queryFn: () => getIncomingGatePass(organizationId, gatePassId),
    staleTime: 15_000,
  })
}

export function useIncomingGatePass(
  organizationId: string | null,
  gatePassId: string | null | undefined,
) {
  return useQuery({
    ...incomingGatePassQueryOptions(organizationId ?? '', gatePassId ?? ''),
    enabled: Boolean(organizationId && gatePassId),
  })
}
