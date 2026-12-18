import { queryOptions, useQuery } from '@tanstack/react-query'
import { getNextDirectEntryToShedNumber } from '@/features/shed/api'

export function nextDirectEntryToShedNumberQueryKey(organizationId: string) {
  return ['shed', 'direct-entry-to-shed', 'next-number', organizationId] as const
}

export function nextDirectEntryToShedNumberQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: nextDirectEntryToShedNumberQueryKey(organizationId),
    queryFn: () => getNextDirectEntryToShedNumber(organizationId),
    staleTime: 0,
  })
}

export function useNextDirectEntryToShedNumber(organizationId: string | null) {
  return useQuery({
    ...nextDirectEntryToShedNumberQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}
