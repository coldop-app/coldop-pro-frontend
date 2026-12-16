import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query'
import { listIncomingGatePasses } from '@/features/incoming/api'
import type { ListIncomingGatePassesParams } from '@/features/incoming/types'

export const incomingGatePassesQueryKey = ['incoming', 'gate-passes'] as const

export function incomingGatePassesOrgQueryKey(organizationId: string) {
  return [...incomingGatePassesQueryKey, organizationId] as const
}

export function incomingGatePassesQueryOptions(
  organizationId: string,
  params: ListIncomingGatePassesParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...incomingGatePassesOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) =>
      listIncomingGatePasses(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

/** Keyset-paginated list (newest first). Flatten with `data.pages.flatMap((page) => page.items)`. */
export function useIncomingGatePasses(
  organizationId: string | null,
  params: ListIncomingGatePassesParams = {},
) {
  return useInfiniteQuery({
    ...incomingGatePassesQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
  })
}
