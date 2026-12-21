import type { QueryClient } from '@tanstack/react-query'

import { COMPANY_BOOKS_ID } from '@/features/finances/books-source'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'

export async function refreshTradingPartyData(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['trading'] }),
    queryClient.invalidateQueries({
      queryKey: financesOrganizationKey(COMPANY_BOOKS_ID),
    }),
  ])
}
