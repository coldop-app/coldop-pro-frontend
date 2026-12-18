import { useMemo, useState, type ReactNode } from 'react'
import { FileTextIcon, Loader2Icon, RefreshCwIcon } from 'lucide-react'
import {
  IncomingGatePassCard,
  IncomingGatePassCardSkeleton,
} from '@/components/incoming-gate-pass-card'
import {
  OutgoingGatePassCard,
  OutgoingGatePassCardSkeleton,
} from '@/components/outgoing-gate-pass-card'
import { Button } from '@/components/ui/button'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item'
import {
  normalizeSearchQuery,
  shouldApplySearch,
} from '@/features/daybook/search'
import type { DaybookItem } from '@/features/daybook/types'
import {
  VoidGatePassDialog,
  type VoidableGatePass,
} from '@/features/incoming/components/void-gate-pass-dialog'
import { useVoidIncomingGatePass } from '@/features/incoming/hooks/use-void-incoming-gate-pass'
import { useVoidOutgoingGatePass } from '@/features/outgoing/hooks/use-void-outgoing-gate-pass'
import type { FarmerProfileSearch } from '@/features/people/search'
import { filterFarmerGatePasses } from '@/features/people/utils/filter-farmer-gate-passes'
import { ApiError } from '@/lib/api/client'

export function FarmerGatePassList({
  organizationId,
  entries: allEntries,
  entriesPending,
  entriesFetching,
  entriesError,
  onRefresh,
  search,
}: {
  organizationId: string
  entries: DaybookItem[]
  entriesPending: boolean
  entriesFetching: boolean
  entriesError: Error | null
  onRefresh: () => void
  search: FarmerProfileSearch
}) {
  const [voidTarget, setVoidTarget] = useState<VoidableGatePass | null>(null)

  const normalizedQ = normalizeSearchQuery(search.q ?? '')
  const appliedQ = shouldApplySearch(normalizedQ, search.searchBy)
    ? normalizedQ
    : undefined

  const entries = useMemo(
    () => filterFarmerGatePasses(allEntries, search, appliedQ),
    [allEntries, appliedQ, search],
  )

  const voidIncoming = useVoidIncomingGatePass(organizationId)
  const voidOutgoing = useVoidOutgoingGatePass(organizationId)
  const voidPending = voidIncoming.isPending || voidOutgoing.isPending

  const searching = Boolean(appliedQ || search.fromDate || search.toDate)
  const countLabel = `${entries.length} gate pass${entries.length === 1 ? '' : 'es'}`

  function handleVoid(gatePass: VoidableGatePass, reason: string | undefined) {
    const onSuccess = () => setVoidTarget(null)
    if (gatePass.kind === 'outgoing') {
      voidOutgoing.mutate({ gatePassId: gatePass.id, reason }, { onSuccess })
      return
    }
    voidIncoming.mutate({ gatePassId: gatePass.id, reason }, { onSuccess })
  }

  let body: ReactNode
  if (entriesPending) {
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
  } else if (entriesError) {
    body = (
      <div className="border-border/60 flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-10 text-center">
        <p role="alert" className="text-destructive text-sm">
          {entriesError instanceof ApiError && entriesError.message
            ? entriesError.message
            : 'Could not load gate passes.'}
        </p>
        <Button variant="outline" size="sm" onClick={onRefresh}>
          Try again
        </Button>
      </div>
    )
  } else if (entries.length === 0) {
    body = (
      <div className="bg-muted/10 border-border flex flex-col items-center gap-3 rounded-xl border px-4 py-12 text-center">
        <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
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
              onVoid={(gatePass) =>
                setVoidTarget({
                  id: gatePass.id,
                  gatePassNumber: gatePass.gatePassNumber,
                  farmerName: gatePass.farmerName,
                  isStockTransfer: gatePass.isStockTransfer,
                  kind: 'incoming',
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
                  kind: 'outgoing',
                })
              }
            />
          ),
        )}
      </div>
    )
  }

  return (
    <section className="flex w-full min-w-0 flex-col gap-3">
      <Item variant="outline" size="sm">
        <ItemMedia variant="icon">
          <div className="bg-primary/10 flex h-10 w-10 items-center justify-center rounded-lg">
            <FileTextIcon className="text-primary h-5 w-5" />
          </div>
        </ItemMedia>

        <ItemContent>
          <ItemTitle>
            {entriesPending ? 'Loading gate passes…' : countLabel}
          </ItemTitle>
        </ItemContent>

        <ItemActions>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={entriesFetching}
          >
            {entriesFetching ? (
              <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCwIcon className="mr-2 h-4 w-4" />
            )}
            Refresh
          </Button>
        </ItemActions>
      </Item>

      {body}

      <VoidGatePassDialog
        gatePass={voidTarget}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null)
        }}
        onConfirm={handleVoid}
        isPending={voidPending}
      />
    </section>
  )
}
