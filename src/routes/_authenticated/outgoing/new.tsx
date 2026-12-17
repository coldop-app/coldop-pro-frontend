import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateOutgoingForm } from '@/features/outgoing/components/create-outgoing-form'
import { CreateOutgoingFormSkeleton } from '@/features/outgoing/components/create-outgoing-form-skeleton'
import { STEPS } from '@/features/outgoing/wizard/schema'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/outgoing/new')({
  validateSearch: searchSchema,
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateOutgoingFormSkeleton,
  component: CreateOutgoingForm,
})
