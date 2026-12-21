import { createFileRoute, notFound } from '@tanstack/react-router'
import {
  TradingLedgerProfileNotFound,
  TradingLedgerProfilePage,
  TradingLedgerProfileRouteError,
} from '@/features/trading/ledger-profile-page.tsx'
import { TradingLedgerProfileSkeleton } from '@/features/trading/ledger-profile-skeleton.tsx'
import {
  companyDispatchesQueryOptions,
  companyReceivesQueryOptions,
  purchaseLinksQueryOptions,
  purchasesQueryOptions,
  saleLinksQueryOptions,
  salesQueryOptions,
  tradingLedgersQueryOptions,
} from '@/features/trading/hooks.ts'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/ledgers_/$id')({
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  loader: async ({ context, params }) => {
    const ledgers = await context.queryClient.ensureQueryData(tradingLedgersQueryOptions)
    const ledger = ledgers.find((row) => row.id === params.id)
    if (!ledger) throw notFound()
    void context.queryClient.prefetchQuery(purchasesQueryOptions)
    void context.queryClient.prefetchQuery(salesQueryOptions)
    void context.queryClient.prefetchQuery(companyReceivesQueryOptions)
    void context.queryClient.prefetchQuery(companyDispatchesQueryOptions)
    void context.queryClient.prefetchQuery(purchaseLinksQueryOptions)
    void context.queryClient.prefetchQuery(saleLinksQueryOptions)
    return { ledger }
  },
  pendingComponent: TradingLedgerProfileSkeleton,
  errorComponent: TradingLedgerProfileRouteError,
  notFoundComponent: TradingLedgerProfileNotFound,
  component: TradingLedgerProfilePage,
})
