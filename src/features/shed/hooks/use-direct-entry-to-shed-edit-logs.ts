import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query'
import { listDirectEntryToShedEditLogs } from '@/features/shed/api'
import type { ListDirectEntryToShedEditLogsParams } from '@/features/shed/types'

export const directEntryToShedEditLogsQueryKey = [
  'shed',
  'direct-entry-to-shed',
  'edit-logs',
] as const

export function directEntryToShedEditLogsOrgQueryKey(organizationId: string) {
  return [...directEntryToShedEditLogsQueryKey, organizationId] as const
}

export function directEntryToShedEditLogsQueryOptions(
  organizationId: string,
  params: ListDirectEntryToShedEditLogsParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...directEntryToShedEditLogsOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) =>
      listDirectEntryToShedEditLogs(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

export function useDirectEntryToShedEditLogs(
  organizationId: string | null,
  params: ListDirectEntryToShedEditLogsParams = {},
) {
  return useInfiniteQuery({
    ...directEntryToShedEditLogsQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
  })
}
