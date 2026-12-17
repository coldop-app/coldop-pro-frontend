import { createFileRoute } from '@tanstack/react-router'
import { FinancesPage } from '@/features/finances/components/finances-page'
import { FinancesPageSkeleton } from '@/features/finances/components/finances-page-skeleton'
import { ledgerGroupsQueryOptions } from '@/features/finances/hooks/use-ledger-groups'
import { ledgersQueryOptions } from '@/features/finances/hooks/use-ledgers'
import { vouchersQueryOptions } from '@/features/finances/hooks/use-vouchers'
import { requireFinancesAccess } from '@/features/finances/route-guard'
import { financesSearchSchema } from '@/features/finances/search'

export const Route = createFileRoute('/_authenticated/finances')({
  validateSearch: financesSearchSchema,
  beforeLoad: ({ context }) => requireFinancesAccess(context.queryClient),
  loader: async ({ context }) => {
    const { queryClient, organizationId } = context
    await Promise.all([
      queryClient.ensureQueryData(ledgersQueryOptions(organizationId)),
      queryClient.ensureQueryData(ledgerGroupsQueryOptions(organizationId)),
      queryClient.ensureQueryData(vouchersQueryOptions(organizationId)),
    ])
  },
  pendingComponent: FinancesPageSkeleton,
  component: FinancesPage,
})
