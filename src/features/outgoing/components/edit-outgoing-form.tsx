import { useCallback } from 'react'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import { CreateOutgoingFormSkeleton } from '@/features/outgoing/components/create-outgoing-form-skeleton'
import { useOutgoingGatePass } from '@/features/outgoing/hooks/use-outgoing-gate-pass'
import { OutgoingWizard } from '@/features/outgoing/wizard/OutgoingWizard'
import type { StepId } from '@/features/outgoing/wizard/schema'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

const routeApi = getRouteApi('/_authenticated/outgoing/edit')

/**
 * Outgoing gate pass edit wizard — same steps as create, prefilled from GET details.
 */
export function EditOutgoingForm() {
  const navigate = useNavigate()
  const { step, gatePassId } = routeApi.useSearch()
  const routeNavigate = routeApi.useNavigate()
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const gatePassQuery = useOutgoingGatePass(organizationId, gatePassId)

  const onStepChange = useCallback(
    (next: StepId, options?: { replace?: boolean }) => {
      void routeNavigate({
        search: (prev) => ({ ...prev, step: next }),
        replace: options?.replace,
      })
    },
    [routeNavigate],
  )

  if (!gatePassId) {
    return (
      <PageContent>
        <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
          <p role="alert" className="text-destructive text-sm">
            Missing gate pass. Open edit from the daybook card.
          </p>
          <Button type="button" variant="outline" render={<Link to="/daybook" />}>
            Back to daybook
          </Button>
        </div>
      </PageContent>
    )
  }

  if (gatePassQuery.isError) {
    const message =
      gatePassQuery.error instanceof ApiError && gatePassQuery.error.message
        ? gatePassQuery.error.message
        : 'Could not load this gate pass.'
    return (
      <PageContent>
        <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
          <p role="alert" className="text-destructive text-sm">
            {message}
          </p>
          <Button type="button" variant="outline" onClick={() => void gatePassQuery.refetch()}>
            Try again
          </Button>
        </div>
      </PageContent>
    )
  }

  if (!gatePassQuery.data) {
    return <CreateOutgoingFormSkeleton />
  }

  if (gatePassQuery.data.status === 'voided') {
    return (
      <PageContent>
        <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
          <p role="alert" className="text-destructive text-sm">
            Voided gate passes cannot be edited.
          </p>
          <Button type="button" variant="outline" render={<Link to="/daybook" />}>
            Back to daybook
          </Button>
        </div>
      </PageContent>
    )
  }

  if (gatePassQuery.data.isStockTransfer) {
    return (
      <PageContent>
        <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
          <p role="alert" className="text-destructive text-sm">
            Stock transfer gate passes cannot be edited. You can void them from the daybook.
          </p>
          <Button type="button" variant="outline" render={<Link to="/daybook" />}>
            Back to daybook
          </Button>
        </div>
      </PageContent>
    )
  }

  return (
    <OutgoingWizard
      mode="edit"
      editGatePass={gatePassQuery.data}
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/daybook' })}
    />
  )
}
