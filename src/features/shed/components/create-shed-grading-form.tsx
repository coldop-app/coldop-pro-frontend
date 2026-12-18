import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { GradingShedWizard } from '@/features/shed/grading-wizard/GradingShedWizard'
import type { StepId } from '@/features/shed/grading-wizard/schema'

const routeApi = getRouteApi('/_authenticated/shed/grading-new')

/**
 * Shed grading create wizard (multi-step).
 * Confirm & submit POSTs to /api/v1/owner/facility/shed-grading, then returns to /shed.
 */
export function CreateShedGradingForm() {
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
    <GradingShedWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
