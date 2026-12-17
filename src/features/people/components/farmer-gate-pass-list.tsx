import { useMemo, useState, type ReactNode } from 'react'
import { FileTextIcon, Loader2Icon } from 'lucide-react'
import {
  IncomingGatePassCard,
  IncomingGatePassCardSkeleton,
} from '@/components/incoming-gate-pass-card'
import {
  OutgoingGatePassCard,
  OutgoingGatePassCardSkeleton,
} from '@/components/outgoing-gate-pass-card'
import { Button } from '@/components/ui/button'
import { useDaybookEntries } from '@/features/daybook/hooks/use-daybook-entries'
import {
  normalizeSearchQuery,
  shouldApplySearch,
} from '@/features/daybook/search'
import { VoidGatePassDialog } from '@/features/incoming/components/void-gate-pass-dialog'
import { useVoidIncomingGatePass } from '@/features/incoming/hooks/use-void-incoming-gate-pass'
import type { IncomingGatePassSummary } from '@/features/incoming/types'
import type { FarmerProfileSearch } from '@/features/people/search'
import { ApiError } from '@/lib/api/client'

export function FarmerGatePassList({
  organizationId,
  farmerAccountId,
  search,
}: {
  organizationId: string
  farmerAccountId: string
  search: FarmerProfileSearch
}) {
  const [voidTarget, setVoidTarget] = useState<IncomingGatePassSummary | null>(
    null,
  )

  const normalizedQ = normalizeSearchQuery(search.q ?? '')
  const appliedQ = shouldApplySearch(normalizedQ, search.searchBy)
    ? normalizedQ
    : undefined

  const query = useDaybookEntries(organizationId, {
    farmerAccountId,
    type: search.type,
    sort: search.sort,
    searchBy: search.searchBy,
    q: appliedQ,
    fromDate: search.fromDate,
    toDate: search.toDate,
  })
  const voidGatePass = useVoidIncomingGatePass(organizationId)

  const entries = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  )

  const isInitialLoading = query.isPending && !query.isPlaceholderData
  const searching = Boolean(appliedQ || search.fromDate || search.toDate)

  function handleVoid(
    gatePass: IncomingGatePassSummary,
    reason: string | undefined,
  ) {
    voidGatePass.mutate(
      { gatePassId: gatePass.id, reason },
      { onSuccess: () => setVoidTarget(null) },
    )
  }

  let body: ReactNode
  if (isInitialLoading) {
    body = (
      <div
        className="flex flex-col gap-3"
        aria-busy="true"
        aria-label="Loading gate passes"
      >
        {['a', 'b', 'c'].map((key) =>
          search.type === 'outgoing' ? (
            <OutgoingGatePassCardSkeleton key={key} />
          ) : (
            <IncomingGatePassCardSkeleton key={key} />
          ),
        )}
      </div>
    )
  } else if (query.isError) {
    body = (
      <div className="border-border/60 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-10 text-center">
        <p role="alert" className="text-destructive text-sm">
          {query.error instanceof ApiError && query.error.message
            ? query.error.message
            : 'Could not load gate passes.'}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </div>
    )
  } else if (entries.length === 0) {
    body = (
      <div className="border-border/60 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-12 text-center">
        <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
          <FileTextIcon className="size-5" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium">
            {searching
              ? 'No gate passes match your filters'
              : 'No gate passes yet'}
          </p>
          <p className="text-muted-foreground text-xs">
            {searching
              ? 'Try a different search, date range, or type filter.'
              : 'Incoming and outgoing gate passes for this farmer will appear here.'}
          </p>
        </div>
      </div>
    )
  } else {
    body = (
      <div className="flex flex-col gap-3">
        {entries.map((entry) =>
          entry.kind === 'incoming' ? (
            <IncomingGatePassCard
              key={`incoming-${entry.id}`}
              gatePass={entry}
              onVoid={setVoidTarget}
            />
          ) : (
            <OutgoingGatePassCard
              key={`outgoing-${entry.id}`}
              gatePass={entry}
            />
          ),
        )}

        {query.hasNextPage ? (
          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  Loading…
                </>
              ) : (
                'Load more'
              )}
            </Button>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="space-y-0.5">
        <h2 className="text-base font-semibold tracking-tight">Gate passes</h2>
        <p className="text-muted-foreground text-sm">
          Incoming and outgoing gate passes for this farmer.
        </p>
      </div>
      {body}
      <VoidGatePassDialog
        gatePass={voidTarget}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null)
        }}
        onConfirm={handleVoid}
        isPending={voidGatePass.isPending}
      />
    </section>
  )
}
