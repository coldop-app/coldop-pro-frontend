import { queryOptions, useQuery } from '@tanstack/react-query'
import { getStorageToShed } from '@/features/shed/api'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'

export function storageToShedQueryKey(organizationId: string, storageToShedId: string) {
  return [...shedDaybookOrgQueryKey(organizationId), 'storage-to-shed', storageToShedId] as const
}

export function storageToShedQueryOptions(organizationId: string, storageToShedId: string) {
  return queryOptions({
    queryKey: storageToShedQueryKey(organizationId, storageToShedId),
    queryFn: () => getStorageToShed(organizationId, storageToShedId),
    staleTime: 15_000,
  })
}

export function useStorageToShed(
  organizationId: string | null,
  storageToShedId: string | null | undefined,
) {
  return useQuery({
    ...storageToShedQueryOptions(organizationId ?? '', storageToShedId ?? ''),
    enabled: Boolean(organizationId && storageToShedId),
  })
}
