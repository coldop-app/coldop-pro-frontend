import { queryOptions, useQuery } from '@tanstack/react-query'
import { getNextShedDispatchNumber } from '@/features/shed/api'

export function nextShedDispatchNumberQueryKey(organizationId: string) {
  return ['shed', 'shed-dispatch', 'next-number', organizationId] as const
}

export function nextShedDispatchNumberQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: nextShedDispatchNumberQueryKey(organizationId),
    queryFn: () => getNextShedDispatchNumber(organizationId),
    staleTime: 0,
  })
}

export function useNextShedDispatchNumber(organizationId: string | null) {
  return useQuery({
    ...nextShedDispatchNumberQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}
