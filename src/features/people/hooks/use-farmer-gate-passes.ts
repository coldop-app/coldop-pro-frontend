import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { getFarmerGatePasses } from '@/features/people/api'

export const farmerGatePassesRootKey = ['people', 'farmer-gate-passes'] as const

export function farmerGatePassesOrgQueryKey(organizationId: string) {
  return [...farmerGatePassesRootKey, organizationId] as const
}

export function farmerGatePassesQueryKey(
  organizationId: string,
  farmerAccountId: string,
) {
  return [
    ...farmerGatePassesOrgQueryKey(organizationId),
    farmerAccountId,
  ] as const
}

export function farmerGatePassesQueryOptions(
  organizationId: string,
  farmerAccountId: string,
) {
  return queryOptions({
    queryKey: farmerGatePassesQueryKey(organizationId, farmerAccountId),
    queryFn: () => getFarmerGatePasses(organizationId, farmerAccountId),
    staleTime: 30_000,
  })
}

/** All IGP/OGP for one farmer plus catalog (no pagination). */
export function useFarmerGatePasses(
  organizationId: string | null,
  farmerAccountId: string,
) {
  return useQuery({
    ...farmerGatePassesQueryOptions(organizationId ?? '', farmerAccountId),
    enabled: Boolean(organizationId && farmerAccountId),
    placeholderData: keepPreviousData,
  })
}
