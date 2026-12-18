import { Skeleton } from '@/components/ui/skeleton'

export function FarmerProfileSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:gap-6"
      aria-busy="true"
      aria-label="Loading farmer"
    >
      <Skeleton className="h-8 w-20 rounded-full" />

      <div className="border-border overflow-hidden rounded-xl border">
        <div className="flex items-start gap-3 p-6">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-7 w-40" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-5 w-24" />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 px-6 pb-6">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-44 rounded-md" />
          <Skeleton className="h-9 w-40 rounded-md" />
        </div>

        <div className="border-border grid grid-cols-2 gap-4 border-t p-6">
          {['incoming', 'outgoing'].map((key) => (
            <div key={key} className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="size-8 rounded-md" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </div>

      <div className="border-border overflow-hidden rounded-xl border">
        <div className="space-y-2 p-3 sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Skeleton className="h-9 w-full rounded-md sm:w-44" />
            <Skeleton className="h-9 min-w-0 flex-1 rounded-md" />
          </div>
        </div>
        <div className="bg-muted/20 space-y-3 p-3 sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Skeleton className="h-9 w-full rounded-md sm:w-36" />
            <Skeleton className="h-9 w-full rounded-md sm:w-36" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-14 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    </div>
  )
}
