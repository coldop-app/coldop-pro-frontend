import { createFileRoute, notFound } from '@tanstack/react-router'
import { StockLedgerPage } from '@/features/people/stock-ledger/components/stock-ledger-page'
import { StockLedgerSkeleton } from '@/features/people/stock-ledger/components/stock-ledger-skeleton'
import { farmerQueryOptions } from '@/features/people/hooks/use-farmer'
import { farmerGatePassesQueryOptions } from '@/features/people/hooks/use-farmer-gate-passes'
import { requireFacilityOrganization } from '@/features/people/route-guard'
import { stockLedgerSearchSchema } from '@/features/people/stock-ledger/search'
import { ApiError } from '@/lib/api/client'

export const Route = createFileRoute('/_authenticated/people_/$id_/stock-ledger')({
  validateSearch: stockLedgerSearchSchema,
  beforeLoad: () => requireFacilityOrganization(),
  loader: async ({ context, params }) => {
    try {
      const farmer = await context.queryClient.ensureQueryData(
        farmerQueryOptions(context.organizationId, params.id),
      )
      void context.queryClient.prefetchQuery(
        farmerGatePassesQueryOptions(context.organizationId, params.id),
      )
      return { farmer }
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound()
      throw error
    }
  },
  pendingComponent: StockLedgerSkeleton,
  component: StockLedgerPage,
})
