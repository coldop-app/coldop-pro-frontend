import { createFileRoute } from '@tanstack/react-router'
import { SalesPage } from '@/features/trading/pages'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/sales')({
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  component: SalesPage,
})
