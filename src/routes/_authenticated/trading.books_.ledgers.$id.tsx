import { createFileRoute } from '@tanstack/react-router'
import { COMPANY_BOOKS_ID } from '@/features/finances/books-source'
import { FinancesPageSkeleton } from '@/features/finances/components/finances-page-skeleton'
import {
  CompanyLedgerStatementPage,
  CompanyLedgerStatementRouteError,
} from '@/features/finances/components/ledger-statement'
import { ledgerStatementQueryOptions } from '@/features/finances/hooks/use-reports'
import { ledgerStatementSearchSchema } from '@/features/finances/search'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/books_/ledgers/$id')({
  validateSearch: ledgerStatementSearchSchema,
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  loaderDeps: ({ search }) => ({ period: search.period }),
  loader: ({ context, params, deps }) =>
    context.queryClient.ensureQueryData(
      ledgerStatementQueryOptions(COMPANY_BOOKS_ID, params.id, deps.period),
    ),
  pendingComponent: FinancesPageSkeleton,
  errorComponent: CompanyLedgerStatementRouteError,
  component: CompanyLedgerStatementPage,
})
