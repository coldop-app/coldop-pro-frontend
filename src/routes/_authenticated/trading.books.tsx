import { createFileRoute } from '@tanstack/react-router'
import { CompanyFinancesPage } from '@/features/finances/components/finances-page'
import { FinancesPageSkeleton } from '@/features/finances/components/finances-page-skeleton'
import { COMPANY_BOOKS_ID } from '@/features/finances/books-source'
import { ledgerChartQueryOptions } from '@/features/finances/hooks/use-ledger-groups'
import { ledgersQueryOptions } from '@/features/finances/hooks/use-ledgers'
import { vouchersQueryOptions } from '@/features/finances/hooks/use-vouchers'
import { financesSearchSchema } from '@/features/finances/search'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/books')({
  validateSearch: financesSearchSchema,
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(ledgersQueryOptions(COMPANY_BOOKS_ID)),
      context.queryClient.ensureQueryData(ledgerChartQueryOptions(COMPANY_BOOKS_ID)),
      context.queryClient.ensureQueryData(vouchersQueryOptions(COMPANY_BOOKS_ID)),
    ])
  },
  pendingComponent: FinancesPageSkeleton,
  component: CompanyFinancesPage,
})
