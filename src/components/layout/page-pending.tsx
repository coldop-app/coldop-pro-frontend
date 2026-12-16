import { PageContent } from '@/components/layout/page-content'
import { Skeleton } from '@/components/ui/skeleton'

/** Router default pending UI — shown immediately while a route chunk/match resolves. */
export function PagePending() {
  return (
    <PageContent>
      <div
        className="flex flex-col gap-3"
        aria-busy="true"
        aria-label="Loading page"
      >
        <Skeleton className="h-8 w-20 rounded-full" />
        <Skeleton className="h-40 w-full rounded-4xl" />
        <Skeleton className="h-48 w-full rounded-4xl" />
        <Skeleton className="h-36 w-full rounded-4xl" />
      </div>
    </PageContent>
  )
}
