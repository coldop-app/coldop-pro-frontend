import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateShedForm } from '@/features/shed/components/create-shed-form'
import { CreateShedFormSkeleton } from '@/features/shed/components/create-shed-form-skeleton'
import { nextStorageToShedNumberQueryOptions } from '@/features/shed/hooks/use-next-storage-to-shed-number'
import { requireShedAccess } from '@/features/shed/route-guard'
import { STEPS } from '@/features/shed/wizard/schema'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/new')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(nextStorageToShedNumberQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateShedFormSkeleton,
  component: CreateShedForm,
})
