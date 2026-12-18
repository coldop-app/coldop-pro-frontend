import { queryOptions, useQuery } from '@tanstack/react-query'
import { getNextShedGradingNumber } from '@/features/shed/api'

export function nextShedGradingNumberQueryKey(organizationId: string) {
  return ['shed', 'shed-grading', 'next-number', organizationId] as const
}

export function nextShedGradingNumberQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: nextShedGradingNumberQueryKey(organizationId),
    queryFn: () => getNextShedGradingNumber(organizationId),
    staleTime: 0,
  })
}

export function useNextShedGradingNumber(organizationId: string | null) {
  return useQuery({
    ...nextShedGradingNumberQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}
