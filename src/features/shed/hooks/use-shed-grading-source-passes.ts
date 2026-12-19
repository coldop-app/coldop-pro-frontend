import { queryOptions, useQuery } from '@tanstack/react-query'
import { listShedDaybook } from '@/features/shed-daybook/api'
import type {
  ShedDaybookDirectEntryToShedItem,
  ShedDaybookItem,
  ShedDaybookStorageToShedItem,
  ShedDaybookType,
} from '@/features/shed-daybook/types'

export type ShedGradingSourceDaybookItem =
  | ShedDaybookStorageToShedItem
  | ShedDaybookDirectEntryToShedItem

const SOURCE_PASS_PAGE_SIZE = 200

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

async function fetchAllShedDaybookPages(
  organizationId: string,
  farmerAccountId: string,
  type: Extract<ShedDaybookType, 'incoming' | 'direct-incoming'>,
) {
  const items: ShedDaybookItem[] = []
  let cursor: string | undefined

  do {
    const page = await listShedDaybook(organizationId, {
      type,
      farmerAccountId,
      status: 'posted',
      sort: 'latest',
      limit: SOURCE_PASS_PAGE_SIZE,
      cursor,
    })
    items.push(...page.items)
    const nextCursor = page.nextCursor ?? undefined
    if (!nextCursor || nextCursor === cursor) break
    cursor = nextCursor
  } while (cursor)

  return items
}

async function fetchShedGradingSourcePasses(
  organizationId: string,
  farmerAccountId: string,
): Promise<ShedGradingSourceDaybookItem[]> {
  const [incoming, direct] = await Promise.all([
    fetchAllShedDaybookPages(organizationId, farmerAccountId, 'incoming'),
    fetchAllShedDaybookPages(organizationId, farmerAccountId, 'direct-incoming'),
  ])

  const items: ShedGradingSourceDaybookItem[] = []
  for (const item of incoming) {
    if (item.kind === 'storage-to-shed') items.push(item)
  }
  for (const item of direct) {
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
