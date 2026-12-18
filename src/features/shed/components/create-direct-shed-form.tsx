import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { DirectShedWizard } from '@/features/shed/direct-wizard/DirectShedWizard'
import type { StepId } from '@/features/shed/direct-wizard/schema'

const routeApi = getRouteApi('/_authenticated/shed/direct-new')

/**
 * Direct shed incoming create wizard (multi-step).
 * Confirm & submit POSTs to /api/v1/owner/facility/direct-entry-to-shed, then returns to /shed.
 */
export function CreateDirectShedForm() {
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
    <DirectShedWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
