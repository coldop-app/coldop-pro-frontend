import { createFileRoute } from '@tanstack/react-router'
import { PreferencesSettingsPage } from '@/features/settings/components/preferences-settings-page'
import { PreferencesSettingsPending } from '@/features/settings/components/preferences-settings-page-skeleton'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/settings/preferences')({
  loader: ({ context }) => {
    const organizationId = useSessionStore.getState().activeOrganizationId
    if (!organizationId) return

    void context.queryClient.prefetchQuery(
      facilityPreferencesQueryOptions(organizationId),
    )
    void context.queryClient.prefetchQuery(chargesQueryOptions(organizationId))
    void context.queryClient.prefetchQuery(
      commoditiesQueryOptions(organizationId),
    )
  },
  pendingComponent: PreferencesSettingsPending,
  component: PreferencesSettingsPage,
})
