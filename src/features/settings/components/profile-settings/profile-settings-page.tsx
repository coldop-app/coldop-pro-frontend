import { HistoryBackButton } from '@/components/layout/history-back-button'
import { PageContent } from '@/components/layout/page-content'
import { ColdStorageDetails } from '@/features/settings/components/profile-settings/cold-storage-details'
import { ProfileSettingsPageSkeleton } from '@/features/settings/components/profile-settings-page-skeleton'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

function NoFacilityState({ isCompanyOwner }: { isCompanyOwner: boolean }) {
  return (
    <div className="border-border flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-8 text-center">
      <p className="font-heading text-lg font-medium tracking-tight">
        No cold storage selected
      </p>
      <p className="text-muted-foreground max-w-sm text-sm">
        {isCompanyOwner
          ? 'Use the cold storage switcher in the sidebar to open a facility.'
          : 'Ask an owner to assign you to a cold storage.'}
      </p>
    </div>
  )
}

export function ProfileSettingsPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const isCompanyOwner =
    useSessionStore((state) => state.user?.companyRole) === 'owner'
  const profileQuery = useFacilityProfile(organizationId)

  return (
    <PageContent>
      <HistoryBackButton fallbackTo="/settings" />
      {!organizationId ? (
        <NoFacilityState isCompanyOwner={isCompanyOwner} />
      ) : profileQuery.isPending ? (
        <ProfileSettingsPageSkeleton />
      ) : profileQuery.isError || !profileQuery.data ? (
        <div className="border-border rounded-2xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground text-sm">
            Could not load cold storage profile.
          </p>
        </div>
      ) : (
        <ColdStorageDetails
          storage={profileQuery.data}
          organizationId={organizationId}
        />
      )}
    </PageContent>
  )
}
