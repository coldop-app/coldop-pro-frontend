import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query'
import { listOutgoingGatePassEditLogs } from '@/features/outgoing/api'
import type { ListOutgoingGatePassEditLogsParams } from '@/features/outgoing/types'

export const outgoingEditLogsQueryKey = ['outgoing', 'edit-logs'] as const

export function outgoingEditLogsOrgQueryKey(organizationId: string) {
  return [...outgoingEditLogsQueryKey, organizationId] as const
}

export function outgoingEditLogsQueryOptions(
  organizationId: string,
  params: ListOutgoingGatePassEditLogsParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...outgoingEditLogsOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) =>
      listOutgoingGatePassEditLogs(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

export function useOutgoingEditLogs(
  organizationId: string | null,
  params: ListOutgoingGatePassEditLogsParams = {},
) {
  return useInfiniteQuery({
    ...outgoingEditLogsQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
  })
}
