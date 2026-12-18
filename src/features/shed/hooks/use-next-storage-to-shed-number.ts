import { queryOptions, useQuery } from '@tanstack/react-query'
import { getNextStorageToShedNumber } from '@/features/shed/api'

export function nextStorageToShedNumberQueryKey(organizationId: string) {
  return ['shed', 'storage-to-shed', 'next-number', organizationId] as const
}

export function nextStorageToShedNumberQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: nextStorageToShedNumberQueryKey(organizationId),
    queryFn: () => getNextStorageToShedNumber(organizationId),
    staleTime: 0,
  })
}

export function useNextStorageToShedNumber(organizationId: string | null) {
  return useQuery({
    ...nextStorageToShedNumberQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}
