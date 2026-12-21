import { createFileRoute } from '@tanstack/react-router'
import { PurchasesPage } from '@/features/trading/pages'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/purchases')({
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  component: PurchasesPage,
})
