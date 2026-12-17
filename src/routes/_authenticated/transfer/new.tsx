import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateTransferForm } from '@/features/transfer-stock/components/create-transfer-form'
import { CreateTransferFormSkeleton } from '@/features/transfer-stock/components/create-transfer-form-skeleton'
import { STEPS } from '@/features/transfer-stock/wizard/schema'
import { farmersQueryOptions } from '@/features/people/hooks/use-farmers'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/transfer/new')({
  validateSearch: searchSchema,
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(farmersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateTransferFormSkeleton,
  component: CreateTransferForm,
})
