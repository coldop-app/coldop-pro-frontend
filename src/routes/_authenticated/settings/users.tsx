import { createFileRoute } from '@tanstack/react-router'
import { facilitiesQueryOptions } from '@/features/owner/hooks/use-facility-options'
import { UsersSettingsPage } from '@/features/settings/components/user-settings/users-settings-page'
import { UsersSettingsPending } from '@/features/settings/components/user-settings/users-settings-page-skeleton'
import { facilityMembersQueryOptions } from '@/features/settings/hooks/use-facility-members'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/settings/users')({
  loader: ({ context }) => {
    const { activeOrganizationId, user } = useSessionStore.getState()

    if (activeOrganizationId) {
      void context.queryClient.prefetchQuery(
        facilityMembersQueryOptions(activeOrganizationId),
      )
    }

    if (user?.companyRole === 'owner' && user.id) {
      void context.queryClient.prefetchQuery(facilitiesQueryOptions(user.id))
    }
  },
  pendingComponent: UsersSettingsPending,
  component: UsersSettingsPage,
})
