import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query'
import { listStorageToShedEditLogs } from '@/features/shed/api'
import type { ListStorageToShedEditLogsParams } from '@/features/shed/types'

export const storageToShedEditLogsQueryKey = ['shed', 'edit-logs'] as const

export function storageToShedEditLogsOrgQueryKey(organizationId: string) {
  return [...storageToShedEditLogsQueryKey, organizationId] as const
}

export function storageToShedEditLogsQueryOptions(
  organizationId: string,
  params: ListStorageToShedEditLogsParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...storageToShedEditLogsOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) =>
      listStorageToShedEditLogs(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

export function useStorageToShedEditLogs(
  organizationId: string | null,
  params: ListStorageToShedEditLogsParams = {},
) {
  return useInfiniteQuery({
    ...storageToShedEditLogsQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
  })
}
