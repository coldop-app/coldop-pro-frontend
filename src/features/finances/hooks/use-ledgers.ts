import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { listLedgers } from '@/features/finances/api'
import { ledgersQueryKey } from '@/features/finances/hooks/query-keys'
import { mapLedgerApiToUi } from '@/features/finances/mappers/map-ledger'

export function ledgersQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: ledgersQueryKey(organizationId),
    queryFn: async () => {
      const rows = await listLedgers(organizationId)
      return rows.map(mapLedgerApiToUi)
    },
  })
}

export function useLedgers(organizationId: string) {
  return useSuspenseQuery(ledgersQueryOptions(organizationId))
}
