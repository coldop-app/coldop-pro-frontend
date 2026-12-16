import { queryOptions, useQuery } from '@tanstack/react-query'
import { getNextIncomingGatePassNumber } from '@/features/incoming/api'

export function nextGatePassNumberQueryKey(organizationId: string) {
  return ['incoming', 'next-number', organizationId] as const
}

export function nextGatePassNumberQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: nextGatePassNumberQueryKey(organizationId),
    queryFn: () => getNextIncomingGatePassNumber(organizationId),
    // The peeked number moves whenever anyone posts a gate pass.
    staleTime: 0,
  })
}

export function useNextGatePassNumber(organizationId: string | null) {
  return useQuery({
    ...nextGatePassNumberQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}
