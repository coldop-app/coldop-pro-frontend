import { Skeleton } from '@/components/ui/skeleton'

export function TradingLedgersSkeleton() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-3 p-4"
      aria-busy="true"
      aria-label="Loading trading ledgers"
    >
      <Skeleton className="h-11 w-full rounded-xl sm:h-9 sm:w-64" />
      <Skeleton className="h-12 w-full rounded-xl" />
      <Skeleton className="h-10 w-full rounded-xl" />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {['a', 'b', 'c', 'd', 'e', 'f'].map((key) => (
          <li key={key}>
            <Skeleton className="h-40 w-full rounded-4xl" />
          </li>
        ))}
      </ul>
    </div>
  )
}
