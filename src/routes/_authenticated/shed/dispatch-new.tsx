import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateShedDispatchForm } from '@/features/shed/components/create-shed-dispatch-form'
import { CreateShedDispatchFormSkeleton } from '@/features/shed/components/create-shed-dispatch-form-skeleton'
import { DISPATCH_STEPS } from '@/features/shed/dispatch-wizard/schema'
import { nextShedDispatchNumberQueryOptions } from '@/features/shed/hooks/use-next-shed-dispatch-number'
import { requireShedAccess } from '@/features/shed/route-guard'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(DISPATCH_STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/dispatch-new')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(nextShedDispatchNumberQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateShedDispatchFormSkeleton,
  component: CreateShedDispatchForm,
})
