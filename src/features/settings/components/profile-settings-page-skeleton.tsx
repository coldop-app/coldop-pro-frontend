import { HistoryBackButton } from '@/components/layout/history-back-button'
import { PageContent } from '@/components/layout/page-content'
import { Skeleton } from '@/components/ui/skeleton'

export function ChambersSectionSkeleton() {
  return (
    <div
      className="border-border/60 bg-card overflow-hidden rounded-4xl border"
      aria-busy="true"
      aria-label="Loading chambers"
    >
      <div className="border-border flex items-center justify-between border-b p-4">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-9 w-28 rounded-4xl" />
      </div>
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="h-16 w-full rounded-2xl" />
      </div>
    </div>
  )
}

export function ProfileSettingsPageSkeleton() {
  return (
    <div
      className="flex flex-col gap-4"
      aria-busy="true"
      aria-label="Loading profile settings"
    >
      <div className="border-border/60 bg-card overflow-hidden rounded-4xl border">
        <div className="border-border flex items-center gap-3 border-b p-4">
          <Skeleton className="size-12 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-40 max-w-full" />
            <Skeleton className="h-3.5 w-28 max-w-full" />
            <div className="mt-1 flex gap-1.5">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </div>
          <Skeleton className="ml-auto size-9 shrink-0 rounded-xl" />
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-28" />
          </div>
        </div>
      </div>

      <ChambersSectionSkeleton />
    </div>
  )
}

/** Route pendingComponent — page chrome + layout-matched skeleton. */
export function ProfileSettingsPending() {
  return (
    <PageContent>
      <HistoryBackButton fallbackTo="/settings" />
      <ProfileSettingsPageSkeleton />
    </PageContent>
  )
}
