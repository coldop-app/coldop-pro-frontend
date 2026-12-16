import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateIncomingFormSkeleton } from '@/features/incoming/components/create-incoming-form-skeleton'
import { EditIncomingForm } from '@/features/incoming/components/edit-incoming-form'
import { incomingGatePassQueryOptions } from '@/features/incoming/hooks/use-incoming-gate-pass'
import { STEPS } from '@/features/incoming/wizard/schema'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chambersQueryOptions } from '@/features/settings/hooks/use-chambers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  gatePassId: z.string().trim().min(1).optional().catch(undefined),
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/incoming/edit')({
  validateSearch: searchSchema,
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
        incomingGatePassQueryOptions(activeOrganizationId, gatePassId),
      )
    }
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chambersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateIncomingFormSkeleton,
  component: EditIncomingForm,
})
