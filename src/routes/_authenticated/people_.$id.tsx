import { createFileRoute, notFound } from '@tanstack/react-router'
import {
  FarmerProfileNotFound,
  FarmerProfilePage,
  FarmerProfileRouteError,
} from '@/features/people/components/farmer-profile-page'
import { FarmerProfileSkeleton } from '@/features/people/components/farmer-profile-skeleton'
import { farmerQueryOptions } from '@/features/people/hooks/use-farmer'
import { farmerGatePassesQueryOptions } from '@/features/people/hooks/use-farmer-gate-passes'
import { requireFacilityOrganization } from '@/features/people/route-guard'
import { farmerProfileSearchSchema } from '@/features/people/search'
import { ApiError } from '@/lib/api/client'

export const Route = createFileRoute('/_authenticated/people_/$id')({
  validateSearch: farmerProfileSearchSchema,
  beforeLoad: () => requireFacilityOrganization(),
  loader: async ({ context, params }) => {
    try {
      const farmer = await context.queryClient.ensureQueryData(
        farmerQueryOptions(context.organizationId, params.id),
      )
      void context.queryClient.prefetchQuery(
        farmerGatePassesQueryOptions(context.organizationId, params.id),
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
