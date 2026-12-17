import { PageContent } from '@/components/layout/page-content'
import { Skeleton } from '@/components/ui/skeleton'

export function FinancesPageSkeleton() {
  return (
    <PageContent aria-busy="true" aria-label="Loading finances">
      <Skeleton className="h-7 w-24 rounded-full" />
      <Skeleton className="h-11 w-full rounded-full" />
      <Skeleton className="h-14 w-full rounded-xl" />
      <Skeleton className="min-h-64 w-full flex-1 rounded-xl" />
    </PageContent>
  )
}
