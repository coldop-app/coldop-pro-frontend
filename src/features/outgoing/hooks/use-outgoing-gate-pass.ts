import { queryOptions, useQuery } from '@tanstack/react-query'
import { getOutgoingGatePass } from '@/features/outgoing/api'
import { outgoingGatePassesOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-passes'

export function outgoingGatePassQueryKey(organizationId: string, gatePassId: string) {
  return [...outgoingGatePassesOrgQueryKey(organizationId), 'detail', gatePassId] as const
}

export function outgoingGatePassQueryOptions(organizationId: string, gatePassId: string) {
  return queryOptions({
    queryKey: outgoingGatePassQueryKey(organizationId, gatePassId),
    queryFn: () => getOutgoingGatePass(organizationId, gatePassId),
    staleTime: 15_000,
  })
}

export function useOutgoingGatePass(
  organizationId: string | null,
  gatePassId: string | null | undefined,
) {
  return useQuery({
    ...outgoingGatePassQueryOptions(organizationId ?? '', gatePassId ?? ''),
    enabled: Boolean(organizationId && gatePassId),
  })
}
