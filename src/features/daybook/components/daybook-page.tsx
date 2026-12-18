import { useCallback, useMemo, useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { FileTextIcon, Loader2Icon } from "lucide-react"

import {
  IncomingGatePassCard,
  IncomingGatePassCardSkeleton,
} from "@/components/incoming-gate-pass-card"
import {
  OutgoingGatePassCard,
  OutgoingGatePassCardSkeleton,
} from "@/components/outgoing-gate-pass-card"
import { PageContent } from "@/components/layout/page-content"
import { Button } from "@/components/ui/button"
import { DaybookFilters } from "@/features/daybook/components/daybook-filters"
import { DaybookSummary } from "@/features/daybook/components/daybook-summary"
import { useDaybookEntries } from "@/features/daybook/hooks/use-daybook-entries"
import {
  normalizeSearchQuery,
  shouldApplySearch,
} from "@/features/daybook/search"
import {
  DEFAULT_DAYBOOK_LIST_QUERY,
  type DaybookListQuery,
} from "@/features/daybook/types"
import {
  VoidGatePassDialog,
  type VoidableGatePass,
} from "@/features/incoming/components/void-gate-pass-dialog"
import { useVoidIncomingGatePass } from "@/features/incoming/hooks/use-void-incoming-gate-pass"
import { useVoidOutgoingGatePass } from "@/features/outgoing/hooks/use-void-outgoing-gate-pass"
import { ApiError } from "@/lib/api/client"
import { useSessionStore } from "@/stores/session-store"

export function DaybookPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const [listQuery, setListQuery] = useState<DaybookListQuery>(DEFAULT_DAYBOOK_LIST_QUERY)
  const [voidTarget, setVoidTarget] = useState<VoidableGatePass | null>(null)

  const normalizedQ = normalizeSearchQuery(listQuery.q)
  const appliedQ = shouldApplySearch(normalizedQ, listQuery.searchBy)
    ? normalizedQ
    : undefined

  const query = useDaybookEntries(organizationId, {
    type: listQuery.type,
    sort: listQuery.sort,
    searchBy: listQuery.searchBy,
    q: appliedQ,
  })
  const voidIncoming = useVoidIncomingGatePass(organizationId)
  const voidOutgoing = useVoidOutgoingGatePass(organizationId)

  const entries = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  )

  const isInitialLoading =
    Boolean(organizationId) && query.isPending && !query.isPlaceholderData
  const isRefreshing =
    query.isFetching && !query.isFetchingNextPage && !isInitialLoading
  const searching = Boolean(appliedQ)
  const voidPending = voidIncoming.isPending || voidOutgoing.isPending

  const patchListQuery = useCallback((patch: Partial<DaybookListQuery>) => {
    setListQuery((current) => ({ ...current, ...patch }))
  }, [])

  function handleVoid(gatePass: VoidableGatePass, reason: string | undefined) {
    const onSuccess = () => setVoidTarget(null)
    if (gatePass.kind === "outgoing") {
      voidOutgoing.mutate({ gatePassId: gatePass.id, reason }, { onSuccess })
      return
    }
    voidIncoming.mutate({ gatePassId: gatePass.id, reason }, { onSuccess })
  }

  let body: ReactNode
  if (!organizationId) {
    body = (
      <p className="text-muted-foreground py-10 text-center text-sm">
        Select a cold storage to see its gate passes.
      </p>
    )
  } else if (isInitialLoading) {
    body = (
      <div
        className="flex flex-col gap-3"
        aria-busy="true"
        aria-label="Loading gate passes"
      >
        {["a", "b", "c"].map((key) =>
          listQuery.type === "outgoing" ? (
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
            : "Could not load gate passes."}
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
            {searching ? "No gate passes match your search" : "No gate passes yet"}
          </p>
          <p className="text-muted-foreground text-xs">
            {searching
              ? "Try a different gate pass number, parchi, marka or remark."
              : "Add an incoming or outgoing gate pass to start the daybook."}
          </p>
        </div>
        {searching ? null : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              nativeButton={false}
              size="sm"
              render={<Link to="/incoming/new" />}
            >
              Add Incoming
            </Button>
            <Button
              nativeButton={false}
              size="sm"
              variant="outline"
              render={<Link to="/outgoing/new" />}
            >
              Add Outgoing
            </Button>
          </div>
        )}
      </div>
    )
  } else {
    body = (
      <>
        <div className="flex flex-col gap-3">
          {entries.map((entry) =>
            entry.kind === "incoming" ? (
              <IncomingGatePassCard
                key={`incoming-${entry.id}`}
                gatePass={entry}
                onVoid={(gatePass) =>
                  setVoidTarget({
                    id: gatePass.id,
                    gatePassNumber: gatePass.gatePassNumber,
                    farmerName: gatePass.farmerName,
                    isStockTransfer: gatePass.isStockTransfer,
                    kind: "incoming",
                  })
                }
              />
            ) : (
              <OutgoingGatePassCard
                key={`outgoing-${entry.id}`}
                gatePass={entry}
                onVoid={(gatePass) =>
                  setVoidTarget({
                    id: gatePass.id,
                    gatePassNumber: gatePass.gatePassNumber,
                    farmerName: gatePass.farmerName,
                    isStockTransfer: gatePass.isStockTransfer,
                    kind: "outgoing",
                  })
                }
              />
            ),
          )}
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
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        ) : null}
      </>
    )
  }

  return (
    <PageContent>
      <DaybookSummary
        totalGatePasses={entries.length}
        hasMore={Boolean(query.hasNextPage)}
        isLoading={isInitialLoading}
        isRefreshing={isRefreshing}
        onRefresh={() => void query.refetch()}
      />
      <DaybookFilters listQuery={listQuery} onListQueryChange={patchListQuery} />
      {body}
      <VoidGatePassDialog
        gatePass={voidTarget}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null)
        }}
        onConfirm={handleVoid}
        isPending={voidPending}
      />
    </PageContent>
  )
}
