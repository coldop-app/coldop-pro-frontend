import { createFileRoute } from '@tanstack/react-router'
import { FinancesPageSkeleton } from '@/features/finances/components/finances-page-skeleton'
import {
  LedgerStatementPage,
  LedgerStatementRouteError,
} from '@/features/finances/components/ledger-statement'
import { ledgerStatementQueryOptions } from '@/features/finances/hooks/use-reports'
import { requireFinancesAccess } from '@/features/finances/route-guard'
import { ledgerStatementSearchSchema } from '@/features/finances/search'

export const Route = createFileRoute('/_authenticated/finances_/ledgers/$id')({
  validateSearch: ledgerStatementSearchSchema,
  beforeLoad: ({ context }) => requireFinancesAccess(context.queryClient),
  loaderDeps: ({ search }) => ({ period: search.period }),
  loader: ({ context, params, deps }) =>
    context.queryClient.ensureQueryData(
      ledgerStatementQueryOptions(context.organizationId, params.id, deps.period),
    ),
  pendingComponent: FinancesPageSkeleton,
  errorComponent: LedgerStatementRouteError,
  component: LedgerStatementPage,
})
