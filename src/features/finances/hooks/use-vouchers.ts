import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { listVouchers } from '@/features/finances/api'
import { vouchersQueryKey } from '@/features/finances/hooks/query-keys'
import { mapVoucherApiToUi } from '@/features/finances/mappers/map-voucher'
import type { VoucherFilters } from '@/features/finances/types'

export function vouchersQueryOptions(organizationId: string, filters: VoucherFilters = {}) {
  return queryOptions({
    queryKey: vouchersQueryKey(organizationId, filters),
    queryFn: async () => {
      const rows = await listVouchers(organizationId, filters)
      return rows.map(mapVoucherApiToUi)
    },
  })
}

/** Keeps the previous list on screen while a new filter loads instead of suspending the page. */
export function useVouchers(organizationId: string, filters: VoucherFilters = {}) {
  return useQuery({
    ...vouchersQueryOptions(organizationId, filters),
    placeholderData: keepPreviousData,
  })
}
