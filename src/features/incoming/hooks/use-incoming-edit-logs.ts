import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query'
import { listIncomingGatePassEditLogs } from '@/features/incoming/api'
import type { ListIncomingGatePassEditLogsParams } from '@/features/incoming/types'

export const incomingEditLogsQueryKey = ['incoming', 'edit-logs'] as const

export function incomingEditLogsOrgQueryKey(organizationId: string) {
  return [...incomingEditLogsQueryKey, organizationId] as const
}

export function incomingEditLogsQueryOptions(
  organizationId: string,
  params: ListIncomingGatePassEditLogsParams = {},
) {
  return infiniteQueryOptions({
    queryKey: [...incomingEditLogsOrgQueryKey(organizationId), params] as const,
    queryFn: ({ pageParam }) =>
      listIncomingGatePassEditLogs(organizationId, { ...params, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 30_000,
  })
}

export function useIncomingEditLogs(
  organizationId: string | null,
  params: ListIncomingGatePassEditLogsParams = {},
) {
  return useInfiniteQuery({
    ...incomingEditLogsQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
  })
}
