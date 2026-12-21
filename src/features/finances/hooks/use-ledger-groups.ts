import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { listLedgerChart } from '@/features/finances/api'
import { ledgerChartQueryKey } from '@/features/finances/hooks/query-keys'
import { settingsListStaleTime } from '@/lib/query-client'

export function ledgerChartQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: ledgerChartQueryKey(organizationId),
    queryFn: () => listLedgerChart(organizationId),
    staleTime: settingsListStaleTime,
  })
}

export function useLedgerChart(organizationId: string) {
  return useSuspenseQuery(ledgerChartQueryOptions(organizationId))
}
