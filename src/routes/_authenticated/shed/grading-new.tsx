import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateShedGradingForm } from '@/features/shed/components/create-shed-grading-form'
import { CreateShedGradingFormSkeleton } from '@/features/shed/components/create-shed-grading-form-skeleton'
import { nextShedGradingNumberQueryOptions } from '@/features/shed/hooks/use-next-shed-grading-number'
import { STEPS } from '@/features/shed/grading-wizard/schema'
import { requireShedAccess } from '@/features/shed/route-guard'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/grading-new')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(nextShedGradingNumberQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateShedGradingFormSkeleton,
  component: CreateShedGradingForm,
})
