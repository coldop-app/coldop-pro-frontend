import { queryOptions, useQuery } from '@tanstack/react-query'
import { listShedDaybook } from '@/features/shed-daybook/api'
import type {
  ShedDaybookDirectEntryToShedItem,
  ShedDaybookStorageToShedItem,
} from '@/features/shed-daybook/types'

export type ShedGradingSourceDaybookItem =
  | ShedDaybookStorageToShedItem
  | ShedDaybookDirectEntryToShedItem

/**
 * Posted STS + DES passes for a farmer (grading source picker).
 * Uses shed daybook filters — production has no dedicated STS/DES list endpoints.
 */
export function shedGradingSourcePassesQueryKey(
  organizationId: string,
  farmerAccountId: string,
) {
  return [
    'shed',
    'shed-grading',
    'source-passes',
    organizationId,
    farmerAccountId,
  ] as const
}

async function fetchShedGradingSourcePasses(
  organizationId: string,
  farmerAccountId: string,
): Promise<ShedGradingSourceDaybookItem[]> {
  const [incoming, direct] = await Promise.all([
    listShedDaybook(organizationId, {
      type: 'incoming',
      farmerAccountId,
      status: 'posted',
      sort: 'latest',
      limit: 200,
    }),
    listShedDaybook(organizationId, {
      type: 'direct-incoming',
      farmerAccountId,
      status: 'posted',
      sort: 'latest',
      limit: 200,
    }),
  ])

  const items: ShedGradingSourceDaybookItem[] = []
  for (const item of incoming.items) {
    if (item.kind === 'storage-to-shed') items.push(item)
  }
  for (const item of direct.items) {
    if (item.kind === 'direct-entry-to-shed') items.push(item)
  }
  return items
}

export function shedGradingSourcePassesQueryOptions(
  organizationId: string,
  farmerAccountId: string,
) {
  return queryOptions({
    queryKey: shedGradingSourcePassesQueryKey(organizationId, farmerAccountId),
    queryFn: () => fetchShedGradingSourcePasses(organizationId, farmerAccountId),
    staleTime: 15_000,
  })
}

export function useShedGradingSourcePasses(
  organizationId: string | null,
  farmerAccountId: string | null | undefined,
) {
  return useQuery({
    ...shedGradingSourcePassesQueryOptions(
      organizationId ?? '',
      farmerAccountId ?? '',
    ),
    enabled: Boolean(organizationId && farmerAccountId),
  })
}
