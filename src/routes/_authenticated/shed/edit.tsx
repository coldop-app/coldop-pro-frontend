import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateShedFormSkeleton } from '@/features/shed/components/create-shed-form-skeleton'
import { EditShedForm } from '@/features/shed/components/edit-shed-form'
import { storageToShedQueryOptions } from '@/features/shed/hooks/use-storage-to-shed'
import { requireShedAccess } from '@/features/shed/route-guard'
import { STEPS } from '@/features/shed/wizard/schema'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  gatePassId: z.string().trim().min(1).optional().catch(undefined),
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/edit')({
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
        storageToShedQueryOptions(activeOrganizationId, gatePassId),
      )
    }
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateShedFormSkeleton,
  component: EditShedForm,
})
