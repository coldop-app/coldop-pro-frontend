import { createFileRoute, notFound } from '@tanstack/react-router'
import {
  FarmerProfileNotFound,
  FarmerProfilePage,
  FarmerProfileRouteError,
} from '@/features/people/components/farmer-profile-page'
import { FarmerProfileSkeleton } from '@/features/people/components/farmer-profile-skeleton'
import {
  farmerQueryOptions,
  farmerStatsQueryOptions,
} from '@/features/people/hooks/use-farmer'
import { requireFacilityOrganization } from '@/features/people/route-guard'
import { farmerProfileSearchSchema } from '@/features/people/search'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { ApiError } from '@/lib/api/client'

export const Route = createFileRoute('/_authenticated/people_/$id')({
  validateSearch: farmerProfileSearchSchema,
  beforeLoad: () => requireFacilityOrganization(),
  loaderDeps: ({ search }) => ({
    fromDate: search.fromDate,
    toDate: search.toDate,
  }),
  loader: async ({ context, params, deps }) => {
    try {
      const farmer = await context.queryClient.ensureQueryData(
        farmerQueryOptions(context.organizationId, params.id),
      )
      void context.queryClient.prefetchQuery(
        farmerStatsQueryOptions(context.organizationId, params.id, {
          fromDate: deps.fromDate,
          toDate: deps.toDate,
        }),
      )
      void context.queryClient.prefetchQuery(
        facilityPreferencesQueryOptions(context.organizationId),
      )
      void context.queryClient.prefetchQuery(
        commoditiesQueryOptions(context.organizationId),
      )
      return { farmer }
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound()
      throw error
    }
  },
  pendingComponent: FarmerProfileSkeleton,
  errorComponent: FarmerProfileRouteError,
  notFoundComponent: FarmerProfileNotFound,
  component: FarmerProfilePage,
})
