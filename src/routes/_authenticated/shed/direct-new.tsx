import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateDirectShedForm } from '@/features/shed/components/create-direct-shed-form'
import { CreateDirectShedFormSkeleton } from '@/features/shed/components/create-direct-shed-form-skeleton'
import { nextDirectEntryToShedNumberQueryOptions } from '@/features/shed/hooks/use-next-direct-entry-to-shed-number'
import { STEPS } from '@/features/shed/direct-wizard/schema'
import { requireShedAccess } from '@/features/shed/route-guard'
import { facilityProfileQueryOptions } from '@/features/settings/hooks/use-facility-profile'
import { redirect } from '@tanstack/react-router'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/direct-new')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    const access = await requireShedAccess(context.queryClient)
    const profile = await context.queryClient.ensureQueryData(
      facilityProfileQueryOptions(access.organizationId),
    )
    if (profile.potatoTradingEnabled) {
      throw redirect({ to: '/shed', replace: true })
    }
    return access
  },
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(
      nextDirectEntryToShedNumberQueryOptions(activeOrganizationId),
    )
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateDirectShedFormSkeleton,
  component: CreateDirectShedForm,
})
