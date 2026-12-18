import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ShedDispatchWizard } from '@/features/shed/dispatch-wizard/ShedDispatchWizard'
import type { DispatchStepId } from '@/features/shed/dispatch-wizard/schema'

const routeApi = getRouteApi('/_authenticated/shed/dispatch-new')

/**
 * Shed dispatch create wizard (multi-step).
 * Confirm & submit POSTs to /api/v1/owner/facility/shed-dispatch, then returns to /shed.
 */
export function CreateShedDispatchForm() {
  const navigate = useNavigate()
  const { step } = routeApi.useSearch()
  const routeNavigate = routeApi.useNavigate()

  const onStepChange = useCallback(
    (next: DispatchStepId, options?: { replace?: boolean }) => {
      void routeNavigate({ search: { step: next }, replace: options?.replace })
    },
    [routeNavigate],
  )

  return (
    <ShedDispatchWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
