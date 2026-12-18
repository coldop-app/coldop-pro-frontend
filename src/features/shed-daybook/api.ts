import type {
  ListShedDaybookParams,
  ShedDaybookPage,
} from '@/features/shed-daybook/types'
import { api } from '@/lib/api/client'

const shedDaybookPath = '/api/v1/owner/facility/shed-daybook'

export type ListShedDaybookRequest = ListShedDaybookParams & {
  cursor?: string
}

export async function listShedDaybook(
  organizationId: string,
  request: ListShedDaybookRequest = {},
): Promise<ShedDaybookPage> {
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

  const { data } = await api.get<ShedDaybookPage>(shedDaybookPath, {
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
