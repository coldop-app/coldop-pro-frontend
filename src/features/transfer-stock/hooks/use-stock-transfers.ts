import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import {
  listStockTransfers,
  type ListStockTransfersParams,
} from '@/features/transfer-stock/api'

export function stockTransfersOrgQueryKey(organizationId: string) {
  return ['stock-transfers', organizationId] as const
}

export function stockTransfersQueryKey(
  organizationId: string,
  params: Omit<ListStockTransfersParams, 'cursor' | 'limit'> = {},
) {
  return [...stockTransfersOrgQueryKey(organizationId), params] as const
}

export function useStockTransfers(
  organizationId: string | null,
  params: Omit<ListStockTransfersParams, 'cursor'> = {},
) {
  const { limit = 50, ...filters } = params

  return useInfiniteQuery({
    queryKey: stockTransfersQueryKey(organizationId ?? '', filters),
    queryFn: ({ pageParam }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return listStockTransfers(organizationId, {
        ...filters,
        limit,
        cursor: pageParam,
      })
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(organizationId),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}
