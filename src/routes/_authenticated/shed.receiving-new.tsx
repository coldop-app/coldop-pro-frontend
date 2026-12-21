import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateReceivingForm } from '@/features/shed/components/create-receiving-form'
import { CreateReceivingFormSkeleton } from '@/features/shed/components/create-receiving-form-skeleton'
import { STEPS } from '@/features/shed/receiving-wizard/schema'
import { requireShedAccess } from '@/features/shed/route-guard'
import { thekedarLedgersQueryOptions } from '@/features/incoming/hooks/use-thekedar-ledgers'
import { chargesQueryOptions } from '@/features/settings/hooks/use-charges'
import { commoditiesQueryOptions } from '@/features/settings/hooks/use-commodities'
import { facilityPreferencesQueryOptions } from '@/features/settings/hooks/use-facility-preferences'
import { facilityProfileQueryOptions } from '@/features/settings/hooks/use-facility-profile'
import {
  facilityTradingLedgersQueryOptions,
  nextReceivingGatePassNumberQueryOptions,
} from '@/features/trading/hooks.ts'
import { useSessionStore } from '@/stores/session-store'

const searchSchema = z.object({
  step: z.enum(STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/receiving-new')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context }) => {
    const { organizationId } = await requireShedAccess(context.queryClient)
    const profile = await context.queryClient.ensureQueryData(
      facilityProfileQueryOptions(organizationId),
    )
    if (!profile.potatoTradingEnabled || !profile.enabledFeatures.includes('FINANCES')) {
      throw redirect({ to: '/shed', replace: true })
    }
  },
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return

    const { queryClient } = context
    void queryClient.prefetchQuery(
      nextReceivingGatePassNumberQueryOptions(activeOrganizationId),
    )
    void queryClient.prefetchQuery(facilityPreferencesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(commoditiesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(facilityTradingLedgersQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(chargesQueryOptions(activeOrganizationId))
    void queryClient.prefetchQuery(thekedarLedgersQueryOptions(activeOrganizationId))
  },
  pendingComponent: CreateReceivingFormSkeleton,
  component: CreateReceivingForm,
})
