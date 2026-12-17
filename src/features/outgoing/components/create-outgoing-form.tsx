import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { OutgoingWizard } from '@/features/outgoing/wizard/OutgoingWizard'
import type { StepId } from '@/features/outgoing/wizard/schema'

const routeApi = getRouteApi('/_authenticated/outgoing/new')

/**
 * Outgoing gate pass create wizard (up to 4 steps).
 * UI-only for now: Confirm & submit shows a preview toast, then returns to the daybook.
 */
export function CreateOutgoingForm() {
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
    <OutgoingWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/daybook' })}
    />
  )
}
