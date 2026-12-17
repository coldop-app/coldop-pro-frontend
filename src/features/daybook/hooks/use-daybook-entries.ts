import {
  infiniteQueryOptions,
  keepPreviousData,
  useInfiniteQuery,
} from '@tanstack/react-query'
import { listDaybook } from '@/features/daybook/api'
import type { ListDaybookParams } from '@/features/daybook/types'

export const daybookQueryKey = ['daybook'] as const

export function daybookOrgQueryKey(organizationId: string) {
  return [...daybookQueryKey, organizationId] as const
}

export function daybookEntriesQueryOptions(
  organizationId: string,
  params: ListDaybookParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...daybookOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) => listDaybook(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

/** Keyset-paginated merged daybook (incoming + outgoing). */
export function useDaybookEntries(
  organizationId: string | null,
  params: ListDaybookParams = {},
) {
  return useInfiniteQuery({
    ...daybookEntriesQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  })
}
