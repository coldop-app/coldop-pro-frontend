import { Skeleton } from '@/components/ui/skeleton'

export function CreateIncomingFormSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3 p-4"
      aria-busy="true"
      aria-label="Loading create incoming form"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
        <Skeleton className="h-9 w-24 rounded-xl" />
        <div className="overflow-hidden rounded-xl border">
          <div className="border-b bg-muted/30 p-4 sm:p-6">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="mt-2 h-4 w-72 max-w-full" />
          </div>
          <div className="flex flex-col gap-6 p-4 sm:p-6">
            <Skeleton className="h-5 w-40" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {['a', 'b', 'c', 'd'].map((key) => (
                <Skeleton key={key} className="h-10 w-full rounded-md" />
              ))}
            </div>
            <Skeleton className="h-5 w-36" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {['a', 'b', 'c'].map((key) => (
                <Skeleton key={key} className="h-10 w-full rounded-md" />
              ))}
            </div>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-[120px] w-full rounded-md" />
          </div>
          <div className="flex justify-end gap-3 border-t bg-muted/30 p-4 sm:p-6">
            <Skeleton className="h-10 w-24 rounded-md" />
            <Skeleton className="h-10 w-20 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  )
}
