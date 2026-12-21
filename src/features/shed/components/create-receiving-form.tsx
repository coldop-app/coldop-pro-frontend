import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { ReceivingWizard } from '@/features/shed/receiving-wizard/ReceivingWizard'
import type { StepId } from '@/features/shed/receiving-wizard/schema'

const routeApi = getRouteApi('/_authenticated/shed/receiving-new')

export function CreateReceivingForm() {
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
    <ReceivingWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
