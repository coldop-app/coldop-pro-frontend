import { createFileRoute } from '@tanstack/react-router'
import { ProfileSettingsPage } from '@/features/settings/components/profile-settings-page'
import { ProfileSettingsPending } from '@/features/settings/components/profile-settings-page-skeleton'
import { chambersQueryOptions } from '@/features/settings/hooks/use-chambers'
import { facilityProfileQueryOptions } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/settings/profile')({
  loader: ({ context }) => {
    const organizationId = useSessionStore.getState().activeOrganizationId
    if (!organizationId) return

    void context.queryClient.prefetchQuery(
      facilityProfileQueryOptions(organizationId),
    )
    void context.queryClient.prefetchQuery(chambersQueryOptions(organizationId))
  },
  pendingComponent: ProfileSettingsPending,
  component: ProfileSettingsPage,
})
