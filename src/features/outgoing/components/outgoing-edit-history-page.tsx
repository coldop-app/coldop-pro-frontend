import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { format, formatDistanceToNow } from 'date-fns'
import {
  GlobeIcon,
  HistoryIcon,
  MonitorSmartphoneIcon,
  PackageIcon,
  UserIcon,
} from 'lucide-react'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useOutgoingEditLogs } from '@/features/outgoing/hooks/use-outgoing-edit-logs'
import type { OutgoingGatePassEditLogEntry } from '@/features/outgoing/types'
import {
  formatEditChange,
  summarizeUserAgent,
} from '@/features/incoming/utils/format-edit-change'
import { ApiError } from '@/lib/api/client'
import { cn } from '@/lib/utils'
import { useSessionStore } from '@/stores/session-store'

type GatePassEditGroup = {
  gatePassId: string
  gatePassNumber: number
  farmerName: string
  manualParchiNumber: string | null
  latestAt: string
  edits: OutgoingGatePassEditLogEntry[]
}

function groupEditsByGatePass(entries: OutgoingGatePassEditLogEntry[]): GatePassEditGroup[] {
  const byId = new Map<string, GatePassEditGroup>()

  for (const entry of entries) {
    const existing = byId.get(entry.gatePassId)
    if (!existing) {
      byId.set(entry.gatePassId, {
        gatePassId: entry.gatePassId,
        gatePassNumber: entry.gatePassNumber,
        farmerName: entry.farmerName,
        manualParchiNumber: entry.manualParchiNumber,
        latestAt: entry.createdAt,
        edits: [entry],
      })
      continue
    }
    existing.edits.push(entry)
    if (entry.createdAt > existing.latestAt) existing.latestAt = entry.createdAt
  }

  return [...byId.values()]
    .map((group) => ({
      ...group,
      edits: [...group.edits].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }))
    .sort((a, b) => b.latestAt.localeCompare(a.latestAt))
}

function EditEventCard({ entry }: { entry: OutgoingGatePassEditLogEntry }) {
  const when = new Date(entry.createdAt)
  const relative = formatDistanceToNow(when, { addSuffix: true })
  const absolute = format(when, 'EEE, d MMM yyyy, h:mm a')
  const changes = entry.changes.map(formatEditChange)
  const changeCount = changes.length

  return (
    <article className="border-border/70 bg-card/50 overflow-hidden rounded-2xl border border-l-[3px] border-l-primary/70 shadow-sm">
      <header className="border-border/50 space-y-3 border-b px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <time
              dateTime={entry.createdAt}
              className="font-heading text-sm font-semibold tracking-tight"
            >
              {absolute}
            </time>
            <p className="text-muted-foreground text-xs">{relative}</p>
          </div>
          <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums">
            {changeCount} change{changeCount === 1 ? '' : 's'}
          </span>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <UserIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="text-primary font-medium">{entry.actorName}</span>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MonitorSmartphoneIcon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{summarizeUserAgent(entry.userAgent)}</span>
          </span>
          {entry.ipAddress ? (
            <span className="inline-flex items-center gap-1.5">
              <GlobeIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="tabular-nums">{entry.ipAddress}</span>
            </span>
          ) : null}
        </div>
      </header>

      {/* Desktop: Field | Before | After */}
      <div className="hidden sm:block">
        <div
          className="text-muted-foreground grid grid-cols-[minmax(8rem,1.25fr)_1fr_1fr] gap-3 border-b px-5 py-2 text-[11px] font-medium tracking-wide uppercase"
          aria-hidden
        >
          <span>Field</span>
          <span>Before</span>
          <span>After</span>
        </div>
        <ul className="divide-border/50 divide-y">
          {changes.map((change, index) => (
            <li
              key={`${entry.id}-${index}`}
              className="grid grid-cols-[minmax(8rem,1.25fr)_1fr_1fr] gap-3 px-5 py-3 text-sm"
            >
              <span className="text-foreground font-medium">{change.label}</span>
              <span className="text-muted-foreground break-words">{change.from}</span>
              <span className="text-foreground break-words font-medium">{change.to}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Mobile: stacked field blocks */}
      <ul className="divide-border/50 divide-y sm:hidden">
        {changes.map((change, index) => (
          <li key={`${entry.id}-m-${index}`} className="space-y-2 px-4 py-3">
            <p className="text-foreground text-sm font-medium">{change.label}</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="min-w-0 space-y-0.5">
                <p className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                  Before
                </p>
                <p className="text-muted-foreground break-words">{change.from}</p>
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                  After
                </p>
                <p className="text-foreground break-words font-medium">{change.to}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
}

function GatePassHistorySection({ group }: { group: GatePassEditGroup }) {
  return (
    <section className="space-y-3">
      <div className="bg-background/95 supports-backdrop-filter:bg-background/85 sticky top-0 z-10 -mx-1 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-transparent px-1 py-2.5 backdrop-blur">
        <div className="min-w-0">
          <p className="font-heading text-base font-semibold tracking-tight">
            Gate pass #{group.gatePassNumber.toLocaleString('en-IN')}
            <span className="text-muted-foreground font-sans text-sm font-normal">
              {' '}
              · {group.farmerName}
            </span>
          </p>
          <p className="text-muted-foreground text-xs">
            {group.edits.length} edit{group.edits.length === 1 ? '' : 's'}
            {group.manualParchiNumber ? ` · Parchi ${group.manualParchiNumber}` : null}
          </p>
        </div>
        <Button
          nativeButton={false}
          variant="outline"
          size="sm"
          className="h-8 shrink-0"
          render={<Link to="/outgoing/edit" search={{ gatePassId: group.gatePassId }} />}
        >
          View gate pass
        </Button>
      </div>

      <div className="space-y-3">
        {group.edits.map((entry) => (
          <EditEventCard key={entry.id} entry={entry} />
        ))}
      </div>
    </section>
  )
}

function EditHistorySkeleton() {
  return (
    <div className="space-y-8">
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="space-y-3">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ))}
    </div>
  )
}

export function OutgoingEditHistoryPage() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const logsQuery = useOutgoingEditLogs(organizationId)
  const entries = useMemo(
    () => logsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [logsQuery.data],
  )
  const groups = useMemo(() => groupEditsByGatePass(entries), [entries])

  return (
    <PageContent className="mx-auto w-full max-w-4xl">
      <HistoryBackButton fallbackTo="/daybook" className="hidden md:inline-flex" />

      <header className="space-y-1">
        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Daybook
        </p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Outgoing edit history
        </h1>
        <p className="text-muted-foreground text-sm">
          Changes grouped by gate pass — who edited, from which device, and what changed.
        </p>
      </header>

      {!organizationId ? (
        <p className="text-muted-foreground text-sm">Select a cold storage to view edit history.</p>
      ) : logsQuery.isError ? (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-destructive text-sm">
            {logsQuery.error instanceof ApiError && logsQuery.error.message
              ? logsQuery.error.message
              : 'Could not load edit history.'}
          </p>
          <Button type="button" variant="outline" onClick={() => void logsQuery.refetch()}>
            Try again
          </Button>
        </div>
      ) : logsQuery.isPending ? (
        <EditHistorySkeleton />
      ) : groups.length === 0 ? (
        <div className="border-border/60 flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-16 text-center">
          <span className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
            <HistoryIcon className="size-5" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="font-heading text-base font-medium">No edits yet</p>
            <p className="text-muted-foreground text-sm">
              When someone updates an outgoing gate pass, the changes will show up here.
            </p>
          </div>
          <Button nativeButton={false} variant="outline" render={<Link to="/daybook" />}>
            Back to daybook
          </Button>
        </div>
      ) : (
        <div className="space-y-10">
          {groups.map((group) => (
            <GatePassHistorySection key={group.gatePassId} group={group} />
          ))}
          {logsQuery.hasNextPage ? (
            <div className="flex justify-center pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={logsQuery.isFetchingNextPage}
                onClick={() => void logsQuery.fetchNextPage()}
                className={cn(logsQuery.isFetchingNextPage && 'opacity-70')}
              >
                {logsQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground flex items-center justify-center gap-1.5 pb-4 text-xs">
              <PackageIcon className="size-3.5" aria-hidden />
              {groups.length} gate pass{groups.length === 1 ? '' : 'es'} with edits
            </p>
          )}
        </div>
      )}
    </PageContent>
  )
}
