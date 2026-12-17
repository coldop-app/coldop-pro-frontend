import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { facilityProfileQueryOptions } from '@/features/settings/hooks/use-facility-profile'
import { isOwnerDashboardMode, useSessionStore } from '@/stores/session-store'

/**
 * Finances is a per-facility module. Owner dashboard goes back to /dashboard; facilities
 * without FINANCES enabled go to /daybook. Returns the active cold storage id.
 */
export async function requireFinancesAccess(
  queryClient: QueryClient,
): Promise<{ organizationId: string }> {
  if (isOwnerDashboardMode()) {
    throw redirect({ to: '/dashboard', replace: true })
  }

  const { activeOrganizationId } = useSessionStore.getState()
  if (!activeOrganizationId) {
    throw redirect({ to: '/daybook', replace: true })
  }

  const profile = await queryClient.ensureQueryData(
    facilityProfileQueryOptions(activeOrganizationId),
  )
  if (!profile.enabledFeatures.includes('FINANCES')) {
    throw redirect({ to: '/daybook', replace: true })
  }

  return { organizationId: activeOrganizationId }
}
