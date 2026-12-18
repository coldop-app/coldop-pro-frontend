import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateDirectShedFormSkeleton } from '@/features/shed/components/create-direct-shed-form-skeleton'
import { EditDirectShedForm } from '@/features/shed/components/edit-direct-shed-form'
import { STEPS } from '@/features/shed/direct-wizard/schema'
import { directEntryToShedQueryOptions } from '@/features/shed/hooks/use-direct-entry-to-shed'
import { requireShedAccess } from '@/features/shed/route-guard'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  gatePassId: z.string().trim().min(1).optional().catch(undefined),
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/direct-edit')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  loader: ({ context, location }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const gatePassId =
      typeof location.search === 'object' &&
      location.search &&
      'gatePassId' in location.search &&
      typeof location.search.gatePassId === 'string'
        ? location.search.gatePassId
        : undefined

    const { queryClient } = context
    if (gatePassId) {
      void queryClient.prefetchQuery(
        directEntryToShedQueryOptions(activeOrganizationId, gatePassId),
      )
    }
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateDirectShedFormSkeleton,
  component: EditDirectShedForm,
})
