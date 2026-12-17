import { useCallback } from 'react'
import {
  getRouteApi,
  type ErrorComponentProps,
} from '@tanstack/react-router'
import { HistoryBackButton } from '@/components/layout/history-back-button'
import { FarmerGatePassList } from '@/features/people/components/farmer-gate-pass-list'
import { FarmerProfileFilters } from '@/features/people/components/farmer-profile-filters'
import { FarmerProfileHeader } from '@/features/people/components/farmer-profile-header'
import { FarmerStockSummary } from '@/features/people/components/farmer-stock-summary'
import {
  useFarmerStats,
  useFarmerSuspense,
} from '@/features/people/hooks/use-farmer'
import type { FarmerProfileSearch } from '@/features/people/search'
import { ApiError } from '@/lib/api/client'

const routeApi = getRouteApi('/_authenticated/people_/$id')

export function FarmerProfilePage() {
  const { id: farmerAccountId } = routeApi.useParams()
  const { organizationId } = routeApi.useRouteContext()
  const search = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  const { data: farmer } = useFarmerSuspense(organizationId, farmerAccountId)
  const statsQuery = useFarmerStats(organizationId, farmerAccountId, {
    fromDate: search.fromDate,
    toDate: search.toDate,
  })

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

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:gap-5">
      <HistoryBackButton fallbackTo="/people" />

      <FarmerProfileHeader
        farmer={farmer}
        stats={statsQuery.data}
        statsPending={statsQuery.isPending}
      />

      <FarmerProfileFilters search={search} onSearchChange={onSearchChange} />

      <FarmerStockSummary
        organizationId={organizationId}
        farmerAccountId={farmerAccountId}
      />

      <FarmerGatePassList
        organizationId={organizationId}
        farmerAccountId={farmerAccountId}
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
      <HistoryBackButton fallbackTo="/people" />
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
      <HistoryBackButton fallbackTo="/people" />
      <div className="border-border/60 rounded-xl border border-dashed px-4 py-10 text-center">
        <p className="text-sm font-medium">Farmer not found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          This farmer account may have been removed or you do not have access.
        </p>
      </div>
    </div>
  )
}
