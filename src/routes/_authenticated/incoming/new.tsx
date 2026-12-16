import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateIncomingForm } from '@/features/incoming/components/create-incoming-form'
import { CreateIncomingFormSkeleton } from '@/features/incoming/components/create-incoming-form-skeleton'
import { nextGatePassNumberQueryOptions } from '@/features/incoming/hooks/use-next-gate-pass-number'
import { STEPS } from '@/features/incoming/wizard/schema'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chambersQueryOptions } from '@/features/settings/hooks/use-chambers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/incoming/new')({
  validateSearch: searchSchema,
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    // Fresh number every time the wizard opens; the rest is warmed from cache.
    void queryClient.prefetchQuery(nextGatePassNumberQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chambersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateIncomingFormSkeleton,
  component: CreateIncomingForm,
})
