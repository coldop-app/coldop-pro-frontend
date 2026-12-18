import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ShedWizard } from '@/features/shed/wizard/ShedWizard'
import type { StepId } from '@/features/shed/wizard/schema'

const routeApi = getRouteApi('/_authenticated/shed/new')

/**
 * Storage→shed create wizard (4 steps).
 * Confirm & submit POSTs to /api/v1/owner/facility/storage-to-shed, then returns to /shed.
 */
export function CreateShedForm() {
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
    <ShedWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
