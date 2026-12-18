import { queryOptions, useQuery } from '@tanstack/react-query'
import { getDirectEntryToShed } from '@/features/shed/api'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'

export function directEntryToShedQueryKey(
  organizationId: string,
  directEntryToShedId: string,
) {
  return [
    ...shedDaybookOrgQueryKey(organizationId),
    'direct-entry-to-shed',
    directEntryToShedId,
  ] as const
}

export function directEntryToShedQueryOptions(
  organizationId: string,
  directEntryToShedId: string,
) {
  return queryOptions({
    queryKey: directEntryToShedQueryKey(organizationId, directEntryToShedId),
    queryFn: () => getDirectEntryToShed(organizationId, directEntryToShedId),
    staleTime: 15_000,
  })
}

export function useDirectEntryToShed(
  organizationId: string | null,
  directEntryToShedId: string | null | undefined,
) {
  return useQuery({
    ...directEntryToShedQueryOptions(organizationId ?? '', directEntryToShedId ?? ''),
    enabled: Boolean(organizationId && directEntryToShedId),
  })
}
