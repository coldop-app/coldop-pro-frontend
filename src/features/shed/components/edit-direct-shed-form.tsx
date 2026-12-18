import { useCallback } from 'react'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import { CreateDirectShedFormSkeleton } from '@/features/shed/components/create-direct-shed-form-skeleton'
import { DirectShedWizard } from '@/features/shed/direct-wizard/DirectShedWizard'
import type { StepId } from '@/features/shed/direct-wizard/schema'
import { useDirectEntryToShed } from '@/features/shed/hooks/use-direct-entry-to-shed'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

const routeApi = getRouteApi('/_authenticated/shed/direct-edit')

/**
 * Direct shed entry edit wizard — same steps as create, prefilled from GET details.
 */
export function EditDirectShedForm() {
  const navigate = useNavigate()
  const { step, gatePassId } = routeApi.useSearch()
  const routeNavigate = routeApi.useNavigate()
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const gatePassQuery = useDirectEntryToShed(organizationId, gatePassId)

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
            Missing gate pass. Open edit from the shed daybook card.
          </p>
          <Button type="button" variant="outline" render={<Link to="/shed" />}>
            Back to shed
          </Button>
        </div>
      </PageContent>
    )
  }

  if (gatePassQuery.isError) {
    const message =
      gatePassQuery.error instanceof ApiError && gatePassQuery.error.message
        ? gatePassQuery.error.message
        : 'Could not load this direct shed entry.'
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
    return <CreateDirectShedFormSkeleton />
  }

  if (gatePassQuery.data.status === 'voided') {
    return (
      <PageContent>
        <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
          <p role="alert" className="text-destructive text-sm">
            Voided direct shed entries cannot be edited.
          </p>
          <Button type="button" variant="outline" render={<Link to="/shed" />}>
            Back to shed
          </Button>
        </div>
      </PageContent>
    )
  }

  return (
    <DirectShedWizard
      mode="edit"
      editGatePass={gatePassQuery.data}
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
