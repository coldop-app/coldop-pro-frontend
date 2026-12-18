import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { FileTextIcon, Loader2Icon } from 'lucide-react'

import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import {
  VoidGatePassDialog,
  type VoidableGatePass,
} from '@/features/incoming/components/void-gate-pass-dialog'
import { useVoidStorageToShed } from '@/features/shed/hooks/use-void-storage-to-shed'
import { ShedDaybookFilters } from '@/features/shed-daybook/components/shed-daybook-filters'
import { ShedDaybookSummary } from '@/features/shed-daybook/components/shed-daybook-summary'
import {
  ShedGatePassCard,
  ShedGatePassCardSkeleton,
} from '@/features/shed-daybook/components/shed-gate-pass-card'
import { useShedDaybookEntries } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { mapStorageToShedToCardView } from '@/features/shed-daybook/map-storage-to-shed-card'
import {
  normalizeSearchQuery,
  shouldApplySearch,
} from '@/features/shed-daybook/search'
import {
  DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  type ShedDaybookListQuery,
} from '@/features/shed-daybook/types'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

export function ShedDaybookPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const [listQuery, setListQuery] = useState<ShedDaybookListQuery>(
    DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  )
  const [voidTarget, setVoidTarget] = useState<VoidableGatePass | null>(null)

  const normalizedQ = normalizeSearchQuery(listQuery.q)
  const appliedQ = shouldApplySearch(normalizedQ, listQuery.searchBy)
    ? normalizedQ
    : undefined

  const query = useShedDaybookEntries(organizationId, {
    type: listQuery.type,
    sort: listQuery.sort,
    searchBy: listQuery.searchBy,
    q: appliedQ,
  })
  const voidStorageToShed = useVoidStorageToShed(organizationId)

  const entries = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  )

  const isInitialLoading =
    Boolean(organizationId) && query.isPending && !query.isPlaceholderData
  const isRefreshing =
    query.isFetching && !query.isFetchingNextPage && !isInitialLoading
  const searching = Boolean(appliedQ)

  const patchListQuery = useCallback((patch: Partial<ShedDaybookListQuery>) => {
    setListQuery((current) => ({ ...current, ...patch }))
  }, [])

  function handleVoid(gatePass: VoidableGatePass, reason: string | undefined) {
    voidStorageToShed.mutate(
      { storageToShedId: gatePass.id, reason },
      { onSuccess: () => setVoidTarget(null) },
    )
  }

  let body: ReactNode
  if (!organizationId) {
    body = (
      <p className="text-muted-foreground py-10 text-center text-sm">
        Select a cold storage to see its shed entries.
      </p>
    )
  } else if (isInitialLoading) {
    body = (
      <div
        className="flex flex-col gap-3"
        aria-busy="true"
        aria-label="Loading shed entries"
      >
        {['a', 'b', 'c'].map((key) => (
          <ShedGatePassCardSkeleton key={key} />
        ))}
      </div>
    )
  } else if (query.isError) {
    body = (
      <div className="border-border/60 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-4 py-10 text-center">
        <p role="alert" className="text-destructive text-sm">
          {query.error instanceof ApiError && query.error.message
            ? query.error.message
            : 'Could not load shed entries.'}
        </p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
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
            {searching ? 'No shed entries match your search' : 'No shed entries yet'}
          </p>
          <p className="text-muted-foreground text-xs">
            {searching
              ? 'Try a different document number, parchi or remark.'
              : 'Move stock to the shed, add a direct entry, grade, or dispatch to get started.'}
          </p>
        </div>
        {searching ? null : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button nativeButton={false} size="sm" render={<Link to="/shed/new" />}>
              Storage to Shed
            </Button>
            <Button
              nativeButton={false}
              size="sm"
              variant="outline"
              render={<Link to="/shed/direct-new" />}
            >
              Direct Entry
            </Button>
          </div>
        )}
      </div>
    )
  } else {
    body = (
      <>
        <div className="flex flex-col gap-3">
          {entries.map((entry) => {
            if (entry.kind === 'storage-to-shed') {
              const card = mapStorageToShedToCardView(entry)
              return (
                <ShedGatePassCard
                  key={`storage-to-shed-${entry.id}`}
                  entry={card}
                  onVoid={(gatePass) =>
                    setVoidTarget({
                      id: gatePass.id,
                      gatePassNumber: gatePass.gatePassNumber,
                      farmerName: gatePass.farmerName,
                      kind: 'storage-to-shed',
                    })
                  }
                />
              )
            }
            return null
          })}
        </div>
        {query.hasNextPage ? (
          <Button
            variant="outline"
            className="self-center"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? (
              <Loader2Icon className="animate-spin" />
            ) : null}
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        ) : null}
      </>
    )
  }

  return (
    <PageContent>
      <ShedDaybookSummary
        totalEntries={entries.length}
        hasMore={Boolean(query.hasNextPage)}
        isLoading={isInitialLoading}
        isRefreshing={isRefreshing}
        onRefresh={() => void query.refetch()}
      />
      <ShedDaybookFilters listQuery={listQuery} onListQueryChange={patchListQuery} />
      {body}
      <VoidGatePassDialog
        gatePass={voidTarget}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null)
        }}
        onConfirm={handleVoid}
        isPending={voidStorageToShed.isPending}
      />
    </PageContent>
  )
}
