import { Skeleton } from '@/components/ui/skeleton'

export function FarmerProfileSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:gap-6"
      aria-busy="true"
      aria-label="Loading farmer"
    >
      <Skeleton className="h-8 w-20 rounded-full" />

      <div className="border-border/60 overflow-hidden rounded-xl border">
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
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-44 rounded-full" />
          <Skeleton className="h-9 w-40 rounded-full" />
        </div>

        <div className="border-border/60 grid grid-cols-1 gap-5 border-t p-6 sm:grid-cols-2 sm:gap-4">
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

      <Skeleton className="h-28 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  )
}
