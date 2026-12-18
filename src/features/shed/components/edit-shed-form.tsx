import { useCallback } from 'react'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import { CreateShedFormSkeleton } from '@/features/shed/components/create-shed-form-skeleton'
import { useStorageToShed } from '@/features/shed/hooks/use-storage-to-shed'
import { ShedWizard } from '@/features/shed/wizard/ShedWizard'
import type { StepId } from '@/features/shed/wizard/schema'
import { ApiError } from '@/lib/api/client'
import { useSessionStore } from '@/stores/session-store'

const routeApi = getRouteApi('/_authenticated/shed/edit')

/**
 * Storage→shed edit wizard — same steps as create, prefilled from GET details.
 */
export function EditShedForm() {
  const navigate = useNavigate()
  const { step, gatePassId } = routeApi.useSearch()
  const routeNavigate = routeApi.useNavigate()
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const gatePassQuery = useStorageToShed(organizationId, gatePassId)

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
    return <CreateShedFormSkeleton />
  }

  if (gatePassQuery.data.status === 'voided') {
    return (
      <PageContent>
        <div className="mx-auto flex w-full max-w-4xl flex-col items-start gap-3 p-4">
          <p role="alert" className="text-destructive text-sm">
            Voided gate passes cannot be edited.
          </p>
          <Button type="button" variant="outline" render={<Link to="/shed" />}>
            Back to shed
          </Button>
        </div>
      </PageContent>
    )
  }

  return (
    <ShedWizard
      mode="edit"
      editGatePass={gatePassQuery.data}
      step={step}
      onStepChange={onStepChange}
      onComplete={() => navigate({ to: '/shed' })}
    />
  )
}
