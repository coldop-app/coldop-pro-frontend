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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useCreateFloor, useUpdateFloor } from '@/features/settings/hooks/use-chambers'
import type { Floor, UpdateFloorInput } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const formSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  capacity: z.string().regex(/^\d+$/, 'Enter a whole number'),
})

type FormValues = {
  name: string
  capacity: string
}

const errorTitles: Record<string, string> = {
  name_taken: 'Name already used',
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Floor not found',
  no_active_facility: 'Choose a cold storage',
  validation_error: 'Check the form',
}

function floorPatch(floor: Floor, value: FormValues): UpdateFloorInput | null {
  const patch: UpdateFloorInput = {}
  const name = value.name.trim()
  const capacity = Number(value.capacity)
  if (name !== (floor.name ?? '')) patch.name = name
  if (capacity !== floor.capacity) patch.capacity = capacity
  return Object.keys(patch).length === 0 ? null : patch
}

function floorSavedDescription(input: UpdateFloorInput) {
  const name = input.name !== undefined
  const capacity = input.capacity !== undefined
  if (name && capacity) return 'Name and capacity saved.'
  if (name) return 'Name saved.'
  return 'Capacity saved.'
}

function errorTitle(error: unknown) {
  if (error instanceof ApiError && error.code && errorTitles[error.code]) {
    return errorTitles[error.code]
  }
  return 'Could not save floor'
}

function errorDescription(error: unknown) {
  if (error instanceof ApiError && error.message) return error.message
  return 'Could not save this floor.'
}

type FloorFormDialogProps = {
  organizationId: string
  chamberId: string
  floor: Floor | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function FloorFormDialog({
  organizationId,
  chamberId,
  floor,
  open,
  onOpenChange,
}: FloorFormDialogProps) {
  const [serverError, setServerError] = useState<unknown>(null)
  const createFloor = useCreateFloor(organizationId)
  const updateFloor = useUpdateFloor(organizationId)
  const isPending = createFloor.isPending || updateFloor.isPending
  const isEditing = floor !== null

  const form = useForm({
    defaultValues: {
      name: floor?.name ?? '',
      capacity: floor ? String(floor.capacity) : '',
    } satisfies FormValues,
    validators: {
      onChange: formSchema,
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      setServerError(null)

      try {
        if (floor) {
          const input = floorPatch(floor, value)
          if (!input) {
            onOpenChange(false)
            return
          }
          await updateFloor.mutateAsync({ chamberId, floorId: floor.id, input })
          toast.add({
            type: 'success',
            title: 'Floor updated',
            description: floorSavedDescription(input),
          })
        } else {
          const name = value.name.trim()
          await createFloor.mutateAsync({
            chamberId,
            input: { name, capacity: Number(value.capacity) },
          })
          toast.add({
            type: 'success',
            title: 'Floor added',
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
          <DialogTitle>{isEditing ? 'Edit floor' : 'Add floor'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the name or how many bags this floor can hold.'
              : 'Add a floor and how many bags it can hold.'}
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
            <form.Field name="capacity">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched || field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Capacity</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      inputMode="numeric"
                      autoComplete="off"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value.replace(/\D/g, ''))
                      }
                      aria-invalid={isInvalid}
                    />
                    <FieldDescription>How many bags this floor can hold.</FieldDescription>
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
                    {isPending ? 'Saving…' : isEditing ? 'Save changes' : 'Add floor'}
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
