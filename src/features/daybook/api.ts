import type { DaybookPage, ListDaybookParams } from '@/features/daybook/types'
import { api } from '@/lib/api/client'

const daybookPath = '/api/v1/owner/facility/daybook'

export type ListDaybookRequest = ListDaybookParams & {
  cursor?: string
}

export async function listDaybook(
  organizationId: string,
  request: ListDaybookRequest = {},
): Promise<DaybookPage> {
  const {
    type,
    sort,
    searchBy,
    q,
    farmerAccountId,
    status,
    fromDate,
    toDate,
    limit,
    cursor,
  } = request

  const { data } = await api.get<DaybookPage>(daybookPath, {
    params: {
      organizationId,
      type,
      sort,
      searchBy,
      q: q?.trim() || undefined,
      farmerAccountId,
      status,
      fromDate,
      toDate,
      limit,
      cursor,
    },
  })
  return data
}
