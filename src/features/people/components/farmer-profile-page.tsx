import { useCallback, useMemo } from 'react'
import {
  getRouteApi,
  type ErrorComponentProps,
} from '@tanstack/react-router'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import { toast } from '@/components/ui/toast'
import { useLedgers } from '@/features/finances/hooks/use-ledgers'
import { DEFAULT_FINANCES_PERIOD } from '@/features/finances/shared/constants'
import { FarmerGatePassList } from '@/features/people/components/farmer-gate-pass-list'
import { FarmerProfileFilters } from '@/features/people/components/farmer-profile-filters'
import { FarmerProfileHeader } from '@/features/people/components/farmer-profile-header'
import { FarmerStockSummary } from '@/features/people/components/farmer-stock-summary'
import { useFarmerSuspense } from '@/features/people/hooks/use-farmer'
import { useFarmerGatePasses } from '@/features/people/hooks/use-farmer-gate-passes'
import type { FarmerProfileSearch } from '@/features/people/search'
import { buildFarmerStats } from '@/features/people/utils/build-farmer-stats'
import { ApiError } from '@/lib/api/client'

const routeApi = getRouteApi('/_authenticated/people_/$id')

export function FarmerProfilePage() {
  const { id: farmerAccountId } = routeApi.useParams()
  const { organizationId } = routeApi.useRouteContext()
  const search = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  const { data: farmer } = useFarmerSuspense(organizationId, farmerAccountId)
  const gatePassesQuery = useFarmerGatePasses(organizationId, farmerAccountId)
  const { data: ledgers } = useLedgers(organizationId)

  const entries = useMemo(
    () => gatePassesQuery.data?.items ?? [],
    [gatePassesQuery.data?.items],
  )
  const catalog = gatePassesQuery.data?.catalog
  const entriesPending =
    gatePassesQuery.isPending && !gatePassesQuery.isPlaceholderData

  const stats = useMemo(
    () =>
      buildFarmerStats(entries, {
        fromDate: search.fromDate,
        toDate: search.toDate,
      }),
    [entries, search.fromDate, search.toDate],
  )

  const farmerLedger = useMemo(
    () => ledgers.find((ledger) => ledger.farmerAccountId === farmer.id),
    [farmer.id, ledgers],
  )

  const onSearchChange = useCallback(
    (patch: Partial<FarmerProfileSearch>) => {
      void navigate({
        search: (current) => ({
          ...current,
          ...patch,
        }),
        replace: true,
      })
    },
    [navigate],
  )

  const onStockLedgerClick = useCallback(() => {
    void navigate({
      to: '/people/$id/stock-ledger',
      params: { id: farmer.id },
      search: {
        fromDate: search.fromDate,
        toDate: search.toDate,
      },
    })
  }, [farmer.id, navigate, search.fromDate, search.toDate])

  const onFinancialLedgerClick = useCallback(() => {
    if (!farmerLedger) {
      toast.add({ title: 'Financial ledger not found for this farmer' })
      return
    }
    void navigate({
      to: '/finances/ledgers/$id',
      params: { id: farmerLedger.id },
      search: { period: DEFAULT_FINANCES_PERIOD },
    })
  }, [farmerLedger, navigate])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:gap-6">
      <HistoryBackButton fallbackTo="/people" alwaysFallback />

      <FarmerProfileHeader
        farmer={farmer}
        stats={stats}
        statsPending={entriesPending}
        onStockLedgerClick={onStockLedgerClick}
        onFinancialLedgerClick={onFinancialLedgerClick}
      />

      <FarmerProfileFilters search={search} onSearchChange={onSearchChange} />

      <FarmerStockSummary
        entries={entries}
        catalog={catalog}
        entriesPending={entriesPending}
        entriesFetching={gatePassesQuery.isFetching}
        entriesError={gatePassesQuery.error}
        onRefreshEntries={() => void gatePassesQuery.refetch()}
      />

      <FarmerGatePassList
        organizationId={organizationId}
        entries={entries}
        entriesPending={entriesPending}
        entriesFetching={gatePassesQuery.isFetching}
        entriesError={gatePassesQuery.error}
        onRefresh={() => void gatePassesQuery.refetch()}
        search={search}
      />
    </div>
  )
}

export function FarmerProfileRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof ApiError && error.message
      ? error.message
      : error instanceof Error
        ? error.message
        : 'Could not load this farmer.'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <HistoryBackButton fallbackTo="/people" alwaysFallback />
      <div className="border-border/60 rounded-xl border border-dashed px-4 py-10 text-center">
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      </div>
    </div>
  )
}

export function FarmerProfileNotFound() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <HistoryBackButton fallbackTo="/people" alwaysFallback />
      <div className="border-border/60 rounded-xl border border-dashed px-4 py-10 text-center">
        <p className="text-sm font-medium">Farmer not found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          This farmer account may have been removed or you do not have access.
        </p>
      </div>
    </div>
  )
}
