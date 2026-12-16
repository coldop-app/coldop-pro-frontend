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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useUpdateFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import type { FacilityProfile, UpdateColdStorageInput } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const formSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name'),
  logo: z.string(),
  address: z.string().trim().min(1, 'Enter an address'),
  capacity: z.string().regex(/^\d+$/, 'Enter a whole number'),
})

type FormValues = {
  name: string
  logo: string
  address: string
  capacity: string
}

const errorTitles: Record<string, string> = {
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'No cold storage',
  no_active_facility: 'Choose a cold storage',
  validation_error: 'Check the form',
}

function coldStoragePatch(
  storage: FacilityProfile,
  value: FormValues,
): UpdateColdStorageInput | null {
  const patch: UpdateColdStorageInput = {}
  const name = value.name.trim()
  const logo = value.logo.trim()
  const address = value.address.trim()
  const capacity = Number(value.capacity)
  const nextLogo = logo.length === 0 ? null : logo

  if (name !== storage.name) patch.name = name
  if (nextLogo !== storage.logo) patch.logo = nextLogo
  if (address !== storage.address) patch.address = address
  if (capacity !== storage.capacity) patch.capacity = capacity

  return Object.keys(patch).length === 0 ? null : patch
}

function coldStorageSavedDescription(patch: UpdateColdStorageInput) {
  const logoCleared = 'logo' in patch && patch.logo === null
  const labels: string[] = []
  if (patch.name !== undefined) labels.push('Name')
  if ('logo' in patch && patch.logo !== null) labels.push('Logo')
  if (patch.address !== undefined) labels.push('Address')
  if (patch.capacity !== undefined) labels.push('Capacity')

  const saved =
    labels.length === 0
      ? ''
      : labels.length === 1
        ? `${labels[0]} saved.`
        : labels.length === 2
          ? `${labels[0]} and ${labels[1].toLowerCase()} saved.`
          : `${labels[0]}, ${labels
              .slice(1, -1)
              .map((label) => label.toLowerCase())
              .join(', ')}, and ${labels[labels.length - 1].toLowerCase()} saved.`
  const removed = logoCleared ? 'Logo removed.' : ''
  return [saved, removed].filter(Boolean).join(' ')
}

function errorTitle(error: unknown) {
  if (error instanceof ApiError && error.code && errorTitles[error.code]) {
    return errorTitles[error.code]
  }
  return 'Could not update cold storage'
}

function errorDescription(error: unknown) {
  if (error instanceof ApiError && error.message) return error.message
  return 'Could not update this cold storage.'
}

type EditColdStorageDialogProps = {
  organizationId: string
  storage: FacilityProfile
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditColdStorageDialog({
  organizationId,
  storage,
  open,
  onOpenChange,
}: EditColdStorageDialogProps) {
  const [serverError, setServerError] = useState<unknown>(null)
  const updateStorage = useUpdateFacilityProfile(organizationId)

  const form = useForm({
    defaultValues: {
      name: storage.name,
      logo: storage.logo ?? '',
      address: storage.address,
      capacity: String(storage.capacity),
    } satisfies FormValues,
    validators: {
      onChange: formSchema,
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      const input = coldStoragePatch(storage, value)
      if (!input) {
        onOpenChange(false)
        return
      }

      setServerError(null)

      try {
        await updateStorage.mutateAsync(input)
        toast.add({
          type: 'success',
          title: 'Cold storage updated',
          description: coldStorageSavedDescription(input),
        })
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
        if (updateStorage.isPending) return
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit cold storage</DialogTitle>
          <DialogDescription>
            Update the name, logo, address, or capacity for this facility.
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
                      autoComplete="organization"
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

            <form.Field name="logo">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched || field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Logo URL</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="url"
                      inputMode="url"
                      placeholder="https://"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                    />
                    <FieldDescription>Leave it empty to remove the logo.</FieldDescription>
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="address">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched || field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Address</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      autoComplete="street-address"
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
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={updateStorage.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <form.Subscribe selector={(state) => state.canSubmit}>
                {(canSubmit) => (
                  <Button type="submit" disabled={!canSubmit || updateStorage.isPending}>
                    {updateStorage.isPending ? (
                      <LoaderCircleIcon className="animate-spin" />
                    ) : null}
                    {updateStorage.isPending ? 'Saving…' : 'Save changes'}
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
