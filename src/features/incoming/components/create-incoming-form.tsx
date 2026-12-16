import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { IncomingWizard } from '@/features/incoming/wizard/IncomingWizard'
import type { StepId } from '@/features/incoming/wizard/schema'

const routeApi = getRouteApi('/_authenticated/incoming/new')

/**
 * Incoming gate pass create wizard (4 steps).
 * Confirm & submit POSTs to /api/v1/owner/facility/incoming-gate-passes, then returns to the daybook.
 */
export function CreateIncomingForm() {
  const navigate = useNavigate()
  const { step } = routeApi.useSearch()
  const routeNavigate = routeApi.useNavigate()

  const onStepChange = useCallback(
    (next: StepId, options?: { replace?: boolean }) => {
      void routeNavigate({ search: { step: next }, replace: options?.replace })
    },
    [routeNavigate],
  )

  return (
    <IncomingWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/daybook' })}
    />
  )
}
