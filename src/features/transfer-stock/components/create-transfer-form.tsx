import { useCallback } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { TransferWizard } from '@/features/transfer-stock/wizard/TransferWizard'
import type { StepId } from '@/features/transfer-stock/wizard/schema'

const routeApi = getRouteApi('/_authenticated/transfer/new')

export function CreateTransferForm() {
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
    <TransferWizard
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/daybook' })}
    />
  )
}
