import { createFileRoute } from '@tanstack/react-router'
import { PeoplePage } from '@/features/people/components/people-page'
import { PeoplePageSkeleton } from '@/features/people/components/people-page-skeleton'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { facilityProfileQueryOptions } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/people')({
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    void context.queryClient.prefetchQuery(
      farmersQueryOptions(activeOrganizationId),
    )
    void context.queryClient.prefetchQuery(
      facilityProfileQueryOptions(activeOrganizationId),
    )
  },
  pendingComponent: PeoplePageSkeleton,
  component: PeoplePage,
})
