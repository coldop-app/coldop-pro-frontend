import { LoaderCircleIcon } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { useDeleteChamber, useDeleteFloor } from '@/features/settings/hooks/use-chambers'
import { ApiError } from '@/lib/api/client'

export type LayoutRemoval =
  | { kind: 'chamber'; chamberId: string; label: string }
  | { kind: 'floor'; chamberId: string; floorId: string; label: string }

const errorTitles: Record<string, string> = {
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Not found',
  no_active_facility: 'Choose a cold storage',
}

function errorTitle(error: unknown) {
  if (error instanceof ApiError && error.code && errorTitles[error.code]) {
    return errorTitles[error.code]
  }
  return 'Could not delete'
}

function errorDescription(error: unknown) {
  if (error instanceof ApiError && error.message) return error.message
  return 'Could not delete this.'
}

type RemoveLayoutDialogProps = {
  organizationId: string
  target: LayoutRemoval | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RemoveLayoutDialog({
  organizationId,
  target,
  open,
  onOpenChange,
}: RemoveLayoutDialogProps) {
  const [serverError, setServerError] = useState<unknown>(null)
  const deleteChamber = useDeleteChamber(organizationId)
  const deleteFloor = useDeleteFloor(organizationId)
  const isPending = deleteChamber.isPending || deleteFloor.isPending

  async function confirm() {
    if (!target) return
    setServerError(null)

    try {
      if (target.kind === 'chamber') {
        await deleteChamber.mutateAsync(target.chamberId)
        toast.add({
          type: 'success',
          title: 'Chamber removed',
          description: `${target.label} was removed.`,
        })
      } else {
        await deleteFloor.mutateAsync({
          chamberId: target.chamberId,
          floorId: target.floorId,
        })
        toast.add({
          type: 'success',
          title: 'Floor removed',
          description: `${target.label} was removed.`,
        })
      }
      onOpenChange(false)
    } catch (error) {
      setServerError(error)
      toast.add({
        type: 'error',
        title: errorTitle(error),
        description: errorDescription(error),
      })
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        if (!next) setServerError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {target?.label ?? 'this'}?</DialogTitle>
          <DialogDescription>
            {target?.kind === 'chamber'
              ? 'This chamber and its floors are removed from the cold storage.'
              : 'This floor is removed from the chamber.'}
          </DialogDescription>
        </DialogHeader>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>{errorTitle(serverError)}</AlertTitle>
            <AlertDescription>{errorDescription(serverError)}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button variant="destructive" disabled={isPending || !target} onClick={() => void confirm()}>
            {isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
            {isPending ? 'Removing…' : 'Remove'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
