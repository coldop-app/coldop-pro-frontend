import { redirect } from '@tanstack/react-router'
import { isOwnerDashboardMode, useSessionStore } from '@/stores/session-store'

/**
 * Farmer profile is facility-scoped. Owner dashboard and missing org redirect away.
 */
export function requireFacilityOrganization(): { organizationId: string } {
  if (isOwnerDashboardMode()) {
    throw redirect({ to: '/dashboard', replace: true })
  }

  const { activeOrganizationId } = useSessionStore.getState()
  if (!activeOrganizationId) {
    throw redirect({ to: '/people', replace: true })
  }

  return { organizationId: activeOrganizationId }
}
