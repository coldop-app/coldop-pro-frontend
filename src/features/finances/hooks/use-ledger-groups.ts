import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { listLedgerGroups } from '@/features/finances/api'
import { ledgerGroupsQueryKey } from '@/features/finances/hooks/query-keys'
import { settingsListStaleTime } from '@/lib/query-client'

export function ledgerGroupsQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: ledgerGroupsQueryKey(organizationId),
    queryFn: () => listLedgerGroups(organizationId),
    staleTime: settingsListStaleTime,
  })
}

export function useLedgerGroups(organizationId: string) {
  return useSuspenseQuery(ledgerGroupsQueryOptions(organizationId))
}
