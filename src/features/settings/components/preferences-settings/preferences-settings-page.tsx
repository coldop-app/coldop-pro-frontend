import type { ReactNode } from 'react'
import { SproutIcon } from 'lucide-react'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import { PageContent } from '@/components/layout/page-content'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { ChargesSection } from '@/features/settings/components/preferences-settings/charges-section'
import { CommoditiesSection } from '@/features/settings/components/preferences-settings/commodities-section'
import { GeneralSettings } from '@/features/settings/components/preferences-settings/general-settings'
import {
  PreferencesChargesSkeleton,
  PreferencesCommoditiesSkeleton,
  PreferencesGeneralSkeleton,
} from '@/features/settings/components/preferences-settings-page-skeleton'
import { useCharges } from '@/features/settings/hooks/use-charges'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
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

function PreferencesSection({
  title,
  description,
  children,
}: {
  title: ReactNode
  description?: string
  children: ReactNode
}) {
  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

export function PreferencesSettingsPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const isCompanyOwner =
    useSessionStore((state) => state.user?.companyRole) === 'owner'
  const preferencesQuery = useFacilityPreferences(organizationId)
  const chargesQuery = useCharges(organizationId)
  const commoditiesQuery = useCommodities(organizationId)

  return (
    <PageContent>
      <HistoryBackButton fallbackTo="/settings" />
      {!organizationId ? (
        <NoFacilityState isCompanyOwner={isCompanyOwner} />
      ) : (
        <section className="flex flex-col gap-3" aria-label="Preference sections">
          {preferencesQuery.isPending ? (
            <PreferencesGeneralSkeleton />
          ) : preferencesQuery.isError || !preferencesQuery.data ? (
            <div className="border-border rounded-2xl border border-dashed p-8 text-center">
              <p className="text-muted-foreground text-sm">
                Could not load preferences.
              </p>
            </div>
          ) : (
            <PreferencesSection title="General settings">
              <GeneralSettings
                organizationId={organizationId}
                preferences={preferencesQuery.data}
              />
            </PreferencesSection>
          )}

          {chargesQuery.isPending ? (
            <PreferencesChargesSkeleton />
          ) : (
            <PreferencesSection
              title="Manage Charges"
              description="Labour and other charges."
            >
              <ChargesSection organizationId={organizationId} />
            </PreferencesSection>
          )}

          {commoditiesQuery.isPending ? (
            <PreferencesCommoditiesSkeleton />
          ) : (
            <PreferencesSection
              title={
                <span className="inline-flex items-center gap-2">
                  <SproutIcon className="text-primary size-4" aria-hidden />
                  Commodities
                </span>
              }
              description="Manage each commodity with individual varieties and bag sizes."
            >
              <CommoditiesSection organizationId={organizationId} />
            </PreferencesSection>
          )}
        </section>
      )}
    </PageContent>
  )
}
