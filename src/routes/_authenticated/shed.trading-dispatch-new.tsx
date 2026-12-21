import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { TradingDispatchPage, TRADING_DISPATCH_STEPS } from '@/features/trading/facility-pages'
import { requireShedAccess } from '@/features/shed/route-guard'
import { facilityProfileQueryOptions } from '@/features/settings/hooks/use-facility-profile'

const searchSchema = z.object({
  step: z.enum(TRADING_DISPATCH_STEPS).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/shed/trading-dispatch-new')({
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
  component: TradingDispatchPage,
})
