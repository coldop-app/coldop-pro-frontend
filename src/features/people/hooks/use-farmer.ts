import {
  keepPreviousData,
  queryOptions,
  useQuery,
  useSuspenseQuery,
} from '@tanstack/react-query'
import {
  getFarmer,
  getFarmerStats,
  getFarmerStockSummary,
} from '@/features/people/api'
import type { FarmerStatsParams } from '@/features/people/types'

export const farmerQueryKey = ['people', 'farmer'] as const
export const farmerStatsQueryKey = ['people', 'farmer-stats'] as const
export const farmerStockSummaryQueryKey = [
  'people',
  'farmer-stock-summary',
] as const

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

export function farmerStatsQueryOptions(
  organizationId: string,
  farmerAccountId: string,
  params: FarmerStatsParams = {},
) {
  return queryOptions({
    queryKey: [
      ...farmerStatsQueryKey,
      organizationId,
      farmerAccountId,
      params,
    ] as const,
    queryFn: () => getFarmerStats(organizationId, farmerAccountId, params),
    staleTime: 30_000,
  })
}

export function useFarmerStats(
  organizationId: string | null,
  farmerAccountId: string,
  params: FarmerStatsParams = {},
) {
  return useQuery({
    ...farmerStatsQueryOptions(organizationId ?? '', farmerAccountId, params),
    enabled: Boolean(organizationId && farmerAccountId),
    placeholderData: keepPreviousData,
  })
}

export function farmerStockSummaryQueryOptions(
  organizationId: string,
  farmerAccountId: string,
  commodityId: string,
) {
  return queryOptions({
    queryKey: [
      ...farmerStockSummaryQueryKey,
      organizationId,
      farmerAccountId,
      commodityId,
    ] as const,
    queryFn: () =>
      getFarmerStockSummary(organizationId, farmerAccountId, commodityId),
    staleTime: 30_000,
  })
}

export function useFarmerStockSummary(
  organizationId: string | null,
  farmerAccountId: string,
  commodityId: string | null,
) {
  return useQuery({
    ...farmerStockSummaryQueryOptions(
      organizationId ?? '',
      farmerAccountId,
      commodityId ?? '',
    ),
    enabled: Boolean(organizationId && farmerAccountId && commodityId),
    placeholderData: keepPreviousData,
  })
}
