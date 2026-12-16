import { useForm } from '@tanstack/react-form'
import { LoaderCircleIcon } from 'lucide-react'
import { useState } from 'react'
import * as z from 'zod'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useCreateChamber, useUpdateChamber } from '@/features/settings/hooks/use-chambers'
import type { Chamber } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const formSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
})

const errorTitles: Record<string, string> = {
  name_taken: 'Name already used',
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Chamber not found',
  no_active_facility: 'Choose a cold storage',
  validation_error: 'Check the form',
}

function errorTitle(error: unknown) {
  if (error instanceof ApiError && error.code && errorTitles[error.code]) {
    return errorTitles[error.code]
  }
  return 'Could not save chamber'
}

function errorDescription(error: unknown) {
  if (error instanceof ApiError && error.message) return error.message
  return 'Could not save this chamber.'
}

type ChamberFormDialogProps = {
  organizationId: string
  chamber: Chamber | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ChamberFormDialog({
  organizationId,
  chamber,
  open,
  onOpenChange,
}: ChamberFormDialogProps) {
  const [serverError, setServerError] = useState<unknown>(null)
  const createChamber = useCreateChamber(organizationId)
  const updateChamber = useUpdateChamber(organizationId)
  const isPending = createChamber.isPending || updateChamber.isPending
  const isEditing = chamber !== null

  const form = useForm({
    defaultValues: { name: chamber?.name ?? '' },
    validators: {
      onChange: formSchema,
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      const name = value.name.trim()
      setServerError(null)

      try {
        if (chamber) {
          if (name === (chamber.name ?? '')) {
            onOpenChange(false)
            return
          }
          await updateChamber.mutateAsync({ chamberId: chamber.id, input: { name } })
          toast.add({
            type: 'success',
            title: 'Chamber updated',
            description: 'Name saved.',
          })
        } else {
          await createChamber.mutateAsync({ name })
          toast.add({
            type: 'success',
            title: 'Chamber added',
            description: `${name} was added.`,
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
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit chamber' : 'Add chamber'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update the name of this chamber.' : 'Add a chamber to this cold storage.'}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            {serverError ? (
              <Alert variant="destructive">
                <AlertTitle>{errorTitle(serverError)}</AlertTitle>
                <AlertDescription>{errorDescription(serverError)}</AlertDescription>
              </Alert>
            ) : null}
            <form.Field name="name">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched || field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <form.Subscribe selector={(state) => state.canSubmit}>
                {(canSubmit) => (
                  <Button type="submit" disabled={!canSubmit || isPending}>
                    {isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
                    {isPending ? 'Saving…' : isEditing ? 'Save changes' : 'Add chamber'}
                  </Button>
                )}
              </form.Subscribe>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
