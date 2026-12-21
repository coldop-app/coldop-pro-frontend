import { createFileRoute } from '@tanstack/react-router'
import { LinkingPage } from '@/features/trading/pages'
import { requireOwnerTradingAccess } from '@/features/trading/route-guard'

export const Route = createFileRoute('/_authenticated/trading/linking')({
  beforeLoad: ({ context }) => requireOwnerTradingAccess(context.queryClient),
  component: LinkingPage,
})
