import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { FileTextIcon, Loader2Icon } from 'lucide-react'

import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import {
  VoidGatePassDialog,
  type VoidableGatePass,
} from '@/features/incoming/components/void-gate-pass-dialog'
import { useVoidDirectEntryToShed } from '@/features/shed/hooks/use-void-direct-entry-to-shed'
import { useVoidShedDispatch } from '@/features/shed/hooks/use-void-shed-dispatch'
import { useVoidShedGrading } from '@/features/shed/hooks/use-void-shed-grading'
import { useVoidStorageToShed } from '@/features/shed/hooks/use-void-storage-to-shed'
import { ShedDaybookFilters } from '@/features/shed-daybook/components/shed-daybook-filters'
import { ShedDaybookSummary } from '@/features/shed-daybook/components/shed-daybook-summary'
import {
  ReceivingGradeDialog,
  ReceivingMoveDialog,
} from '@/features/shed-daybook/components/receiving-stock-dialogs'
import {
  ShedGatePassCard,
  ShedGatePassCardSkeleton,
} from '@/features/shed-daybook/components/shed-gate-pass-card'
import { useShedDaybookEntries } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { mapDirectEntryToShedToCardView } from '@/features/shed-daybook/map-direct-entry-to-shed-card'
import { mapReceivingGatePassToCardView } from '@/features/shed-daybook/map-receiving-gate-pass-card'
import { mapShedDispatchToCardView } from '@/features/shed-daybook/map-shed-dispatch-card'
import { mapShedGradingToCardView } from '@/features/shed-daybook/map-shed-grading-card'
import { mapStorageToShedToCardView } from '@/features/shed-daybook/map-storage-to-shed-card'
import {
  normalizeSearchQuery,
  shouldApplySearch,
} from '@/features/shed-daybook/search'
import {
  DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  type ShedDaybookListQuery,
  type ShedGatePassCardView,
} from '@/features/shed-daybook/types'
import { ApiError } from '@/lib/api/client'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'
import { voidReceivingGatePass } from '@/features/trading/api.ts'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { shedDaybookQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'

export function ShedDaybookPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const profileQuery = useFacilityProfile(organizationId)
  const potatoTradingEnabled = profileQuery.data?.potatoTradingEnabled ?? false
  const queryClient = useQueryClient()
  const [listQuery, setListQuery] = useState<ShedDaybookListQuery>(
    DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  )
  const [voidTarget, setVoidTarget] = useState<VoidableGatePass | null>(null)
  const [gradeTarget, setGradeTarget] = useState<ShedGatePassCardView | null>(null)
  const [moveTarget, setMoveTarget] = useState<ShedGatePassCardView | null>(null)
  const voidReceiving = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return voidReceivingGatePass(organizationId, id, reason)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shedDaybookQueryKey })
    },
  })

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
  const voidDirectEntryToShed = useVoidDirectEntryToShed(organizationId)
  const voidShedGrading = useVoidShedGrading(organizationId)
  const voidShedDispatch = useVoidShedDispatch(organizationId)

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
    if (gatePass.kind === 'direct-entry-to-shed') {
      voidDirectEntryToShed.mutate(
        { directEntryToShedId: gatePass.id, reason },
        { onSuccess: () => setVoidTarget(null) },
      )
      return
    }
    if (gatePass.kind === 'shed-grading') {
      voidShedGrading.mutate(
        { shedGradingId: gatePass.id, reason },
        { onSuccess: () => setVoidTarget(null) },
      )
      return
    }
    if (gatePass.kind === 'shed-dispatch') {
      voidShedDispatch.mutate(
        { shedDispatchId: gatePass.id, reason },
        { onSuccess: () => setVoidTarget(null) },
      )
      return
    }
    if (gatePass.kind === 'receiving-gate-pass') {
      voidReceiving.mutate(
        { id: gatePass.id, reason },
        { onSuccess: () => setVoidTarget(null) },
      )
      return
    }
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
            {potatoTradingEnabled ? (
              <Button
                nativeButton={false}
                size="sm"
                variant="outline"
                render={<Link to="/shed/receiving-new" />}
              >
                Receiving
              </Button>
            ) : (
              <Button
                nativeButton={false}
                size="sm"
                variant="outline"
                render={<Link to="/shed/direct-new" />}
              >
                Direct Entry
              </Button>
            )}
            <Button
              nativeButton={false}
              size="sm"
              variant="outline"
              render={<Link to="/shed/grading-new" />}
            >
              Grading
            </Button>
            <Button
              nativeButton={false}
              size="sm"
              variant="outline"
              render={<Link to="/shed/dispatch-new" />}
            >
              Dispatch
            </Button>
            {potatoTradingEnabled ? (
              <Button
                nativeButton={false}
                size="sm"
                variant="outline"
                render={<Link to="/shed/trading-dispatch-new" />}
              >
                Trading dispatch
              </Button>
            ) : null}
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
            if (entry.kind === 'direct-entry-to-shed') {
              const card = mapDirectEntryToShedToCardView(entry)
              return (
                <ShedGatePassCard
                  key={`direct-entry-to-shed-${entry.id}`}
                  entry={card}
                  onVoid={(gatePass) =>
                    setVoidTarget({
                      id: gatePass.id,
                      gatePassNumber: gatePass.gatePassNumber,
                      farmerName: gatePass.farmerName,
                      kind: 'direct-entry-to-shed',
                    })
                  }
                />
              )
            }
            if (entry.kind === 'receiving-gate-pass') {
              const card = mapReceivingGatePassToCardView(entry)
              const remaining = card.lots.reduce((sum, lot) => sum + lot.currentQuantity, 0)
              const canGrade =
                card.status === 'posted' &&
                !card.isGradedRestock &&
                remaining > 0 &&
                remaining === card.totalBags
              const canMove = card.status === 'posted' && remaining > 0
              return (
                <ShedGatePassCard
                  key={`receiving-gate-pass-${entry.id}`}
                  entry={card}
                  onVoid={(gatePass) =>
                    setVoidTarget({
                      id: gatePass.id,
                      gatePassNumber: gatePass.gatePassNumber,
                      farmerName: gatePass.farmerName,
                      kind: 'receiving-gate-pass',
                    })
                  }
                  onGrade={canGrade ? setGradeTarget : undefined}
                  onMoveToChamber={canMove ? setMoveTarget : undefined}
                />
              )
            }
            if (entry.kind === 'shed-grading') {
              const card = mapShedGradingToCardView(entry)
              return (
                <ShedGatePassCard
                  key={`shed-grading-${entry.id}`}
                  entry={card}
                  onVoid={(gatePass) =>
                    setVoidTarget({
                      id: gatePass.id,
                      gatePassNumber: gatePass.gatePassNumber,
                      farmerName: gatePass.farmerName,
                      kind: 'shed-grading',
                    })
                  }
                />
              )
            }
            if (entry.kind === 'shed-dispatch') {
              const card = mapShedDispatchToCardView(entry)
              return (
                <ShedGatePassCard
                  key={`shed-dispatch-${entry.id}`}
                  entry={card}
                  onVoid={(gatePass) =>
                    setVoidTarget({
                      id: gatePass.id,
                      gatePassNumber: gatePass.gatePassNumber,
                      farmerName: gatePass.farmerName,
                      kind: 'shed-dispatch',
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

  const isVoidPending =
    voidStorageToShed.isPending ||
    voidDirectEntryToShed.isPending ||
    voidShedGrading.isPending ||
    voidShedDispatch.isPending ||
    voidReceiving.isPending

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
        isPending={isVoidPending}
      />
      {organizationId ? (
        <>
          <ReceivingGradeDialog
            entry={gradeTarget}
            organizationId={organizationId}
            onOpenChange={(open) => {
              if (!open) setGradeTarget(null)
            }}
            onSaved={() => {
              void queryClient.invalidateQueries({ queryKey: shedDaybookQueryKey })
            }}
          />
          <ReceivingMoveDialog
            entry={moveTarget}
            organizationId={organizationId}
            onOpenChange={(open) => {
              if (!open) setMoveTarget(null)
            }}
            onSaved={() => {
              void queryClient.invalidateQueries({ queryKey: shedDaybookQueryKey })
            }}
          />
        </>
      ) : null}
    </PageContent>
  )
}
