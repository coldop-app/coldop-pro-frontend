import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { companyProfileQueryOptions } from '@/features/trading/hooks.ts'
import { isCompanyOwner, isOwnerDashboardMode } from '@/stores/session-store'

export async function requireOwnerTradingAccess(queryClient: QueryClient) {
  if (!isCompanyOwner() || !isOwnerDashboardMode()) {
    throw redirect({ to: '/daybook', replace: true })
  }
  const company = await queryClient.ensureQueryData(companyProfileQueryOptions)
  if (!company.enabledFeatures.includes('POTATO_TRADING')) {
    throw redirect({ to: '/dashboard', replace: true })
  }
}
