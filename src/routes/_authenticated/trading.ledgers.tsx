import { createFileRoute } from '@tanstack/react-router'
import { TradingLedgersSkeleton } from '@/features/trading/ledgers-skeleton.tsx'
import { TradingLedgersPage } from '@/features/trading/pages'
import {
  purchasesQueryOptions,
  salesQueryOptions,
  tradingLedgersQueryOptions,
} from '@/features/trading/hooks.ts'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/ledgers')({
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(tradingLedgersQueryOptions)
    void context.queryClient.prefetchQuery(purchasesQueryOptions)
    void context.queryClient.prefetchQuery(salesQueryOptions)
  },
  pendingComponent: TradingLedgersSkeleton,
  component: TradingLedgersPage,
})
