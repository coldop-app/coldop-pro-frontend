import { queryOptions, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { listFarmers } from '@/features/people/api'
import { settingsListStaleTime } from '@/lib/query-client'

export const farmersQueryKey = ['people', 'farmers'] as const

export function farmersQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: [...farmersQueryKey, organizationId] as const,
    queryFn: () => listFarmers(organizationId),
    staleTime: settingsListStaleTime,
  })
}

export function useFarmers(organizationId: string | null) {
  return useQuery({
    ...farmersQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useFarmersSuspense(organizationId: string) {
  return useSuspenseQuery(farmersQueryOptions(organizationId))
}
