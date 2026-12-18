import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateOutgoingFormSkeleton } from '@/features/outgoing/components/create-outgoing-form-skeleton'
import { EditOutgoingForm } from '@/features/outgoing/components/edit-outgoing-form'
import { outgoingGatePassQueryOptions } from '@/features/outgoing/hooks/use-outgoing-gate-pass'
import { STEPS } from '@/features/outgoing/wizard/schema'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  gatePassId: z.string().trim().min(1).optional().catch(undefined),
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/outgoing/edit')({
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
        outgoingGatePassQueryOptions(activeOrganizationId, gatePassId),
      )
    }
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateOutgoingFormSkeleton,
  component: EditOutgoingForm,
})
