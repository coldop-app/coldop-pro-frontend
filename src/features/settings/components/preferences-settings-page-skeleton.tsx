import { HistoryBackButton } from '@/components/layout/history-back-button'
import { PageContent } from '@/components/layout/page-content'
import { Skeleton } from '@/components/ui/skeleton'

function PreferencesSectionSkeleton({
  titleWidth = 'w-36',
  rows = 4,
  description = false,
}: {
  titleWidth?: string
  rows?: number
  description?: boolean
}) {
  return (
    <div className="border-border/60 bg-card overflow-hidden rounded-4xl border">
      <div className="border-border space-y-1.5 border-b p-4">
        <Skeleton className={`h-5 ${titleWidth}`} />
        {description ? <Skeleton className="h-3.5 w-48 max-w-full" /> : null}
      </div>
      <div className="flex flex-col gap-3 p-4">
        {Array.from({ length: rows }, (_, index) => (
          <div
            key={index}
            className="flex items-center justify-between gap-3"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-3 w-44 max-w-[80%]" />
            </div>
            <Skeleton className="h-6 w-10 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function PreferencesGeneralSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading general settings">
      <PreferencesSectionSkeleton titleWidth="w-36" rows={5} />
    </div>
  )
}

export function PreferencesChargesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading charges">
      <PreferencesSectionSkeleton
        titleWidth="w-32"
        rows={3}
        description
      />
    </div>
  )
}

export function PreferencesCommoditiesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading commodities">
      <PreferencesSectionSkeleton
        titleWidth="w-28"
        rows={4}
        description
      />
    </div>
  )
}

/** Full-page preferences skeleton (route pending / no-org fallback). */
export function PreferencesSettingsPageSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-label="Loading preferences"
    >
      <PreferencesGeneralSkeleton />
      <PreferencesChargesSkeleton />
      <PreferencesCommoditiesSkeleton />
    </div>
  )
}

/** Route pendingComponent — page chrome + layout-matched skeleton. */
export function PreferencesSettingsPending() {
  return (
    <PageContent>
      <HistoryBackButton fallbackTo="/settings" />
      <PreferencesSettingsPageSkeleton />
    </PageContent>
  )
}
