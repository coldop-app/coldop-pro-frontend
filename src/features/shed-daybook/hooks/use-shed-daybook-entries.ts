import {
  infiniteQueryOptions,
  keepPreviousData,
  useInfiniteQuery,
} from '@tanstack/react-query'
import { listShedDaybook } from '@/features/shed-daybook/api'
import type { ListShedDaybookParams } from '@/features/shed-daybook/types'

export const shedDaybookQueryKey = ['shed-daybook'] as const

export function shedDaybookOrgQueryKey(organizationId: string) {
  return [...shedDaybookQueryKey, organizationId] as const
}

export function shedDaybookEntriesQueryOptions(
  organizationId: string,
  params: ListShedDaybookParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...shedDaybookOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) =>
      listShedDaybook(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

/** Keyset-paginated shed daybook (storage→shed for this slice). */
export function useShedDaybookEntries(
  organizationId: string | null,
  params: ListShedDaybookParams = {},
) {
  return useInfiniteQuery({
    ...shedDaybookEntriesQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  })
}
