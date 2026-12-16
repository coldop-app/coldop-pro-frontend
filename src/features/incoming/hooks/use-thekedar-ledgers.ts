import { queryOptions, useQuery } from '@tanstack/react-query'
import { listThekedarLedgers } from '@/features/incoming/api'
import { settingsListStaleTime } from '@/lib/query-client'

export function thekedarLedgersQueryKey(organizationId: string) {
  return ['incoming', 'thekedar-ledgers', organizationId] as const
}

export function thekedarLedgersQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: thekedarLedgersQueryKey(organizationId),
    queryFn: () => listThekedarLedgers(organizationId),
    staleTime: settingsListStaleTime,
  })
}

export function useThekedarLedgers(organizationId: string | null) {
  return useQuery({
    ...thekedarLedgersQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}
