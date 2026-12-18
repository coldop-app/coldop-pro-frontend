import { queryOptions, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { getFarmer } from '@/features/people/api'

export const farmerQueryKey = ['people', 'farmer'] as const

export function farmerQueryOptions(
  organizationId: string,
  farmerAccountId: string,
) {
  return queryOptions({
    queryKey: [...farmerQueryKey, organizationId, farmerAccountId] as const,
    queryFn: () => getFarmer(organizationId, farmerAccountId),
  })
}

export function useFarmer(
  organizationId: string | null,
  farmerAccountId: string,
) {
  return useQuery({
    ...farmerQueryOptions(organizationId ?? '', farmerAccountId),
    enabled: Boolean(organizationId && farmerAccountId),
  })
}

export function useFarmerSuspense(
  organizationId: string,
  farmerAccountId: string,
) {
  return useSuspenseQuery(farmerQueryOptions(organizationId, farmerAccountId))
}
