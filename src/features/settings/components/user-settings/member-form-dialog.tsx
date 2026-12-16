import { useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { EyeIcon, EyeOffIcon, LoaderCircleIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import * as z from 'zod'
import {
  filterAndSortOptions,
  SearchableOptionCombobox,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { toast } from '@/components/ui/toast'
import {
  membersQueryKey,
  useCreateFacilityMember,
  useUpdateFacilityMember,
} from '@/features/settings/hooks/use-facility-members'
import {
  isMemberNotFound,
  memberErrorMessage,
} from '@/features/settings/member-errors'
import {
  assignableFacilityRoleOptions,
  isAssignableFacilityRole,
  type ColdStorageMember,
  type UpdateMemberInput,
} from '@/features/settings/types'

function memberFormSchema(mode: 'create' | 'edit') {
  return z.object({
    name: z.string().trim().min(1, 'Enter a name'),
    email: z
      .string()
      .trim()
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email'),
    mobileNumber: z
      .string()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
    password: z.string().superRefine((password, context) => {
      if (mode !== 'create') return
      if (password.length < 8) {
        context.addIssue({
          code: 'custom',
          message: 'Password must be at least 8 characters',
        })
      }
      if (password.length > 128) {
        context.addIssue({
          code: 'custom',
          message: 'Password must be at most 128 characters',
        })
      }
    }),
    role: z
      .string()
      .min(1, 'Choose a role')
      .refine(
        (role) => mode === 'edit' || isAssignableFacilityRole(role),
        'Choose a role',
      ),
  })
}

type MemberFormValues = {
  name: string
  email: string
  mobileNumber: string
  password: string
  role: string
}

function nationalNumber(phoneNumber: string) {
  const digits = phoneNumber.replace(/\D/g, '')
  if (digits.startsWith('91') && digits.length >= 12) return digits.slice(2, 12)
  return digits.slice(0, 10)
}

function memberPatch(
  member: ColdStorageMember,
  value: MemberFormValues,
): UpdateMemberInput {
  const patch: UpdateMemberInput = {}
  const name = value.name.trim()
  const email = value.email.trim()
  const phoneNumber = `+91${value.mobileNumber}`

  if (name !== member.name) patch.name = name
  if (email !== member.email) patch.email = email
  if (phoneNumber !== member.phoneNumber) patch.phoneNumber = phoneNumber
  if (value.role !== member.role) patch.role = value.role

  return patch
}

type MemberFormDialogProps = {
  organizationId: string
  member: ColdStorageMember | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MemberFormDialog({
  organizationId,
  member,
  open,
  onOpenChange,
}: MemberFormDialogProps) {
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [roleSearch, setRoleSearch] = useState('')
  const [roleOpen, setRoleOpen] = useState(false)
  const queryClient = useQueryClient()
  const createMember = useCreateFacilityMember(organizationId)
  const updateMember = useUpdateFacilityMember(organizationId)
  const isEditing = member !== null
  const isPending = createMember.isPending || updateMember.isPending
  const schema = memberFormSchema(isEditing ? 'edit' : 'create')
  const roleOptions = useMemo<ComboboxOption[]>(() => {
    const base = assignableFacilityRoleOptions.map((option) => ({
      id: option.value,
      label: option.label,
    }))
    if (member && !isAssignableFacilityRole(member.role)) {
      return [
        ...base,
        {
          id: member.role,
          label: member.role.charAt(0).toUpperCase() + member.role.slice(1),
        },
      ]
    }
    return base
  }, [member])
  const sortedRoleOptions = useMemo(
    () => filterAndSortOptions(roleSearch, roleOptions),
    [roleSearch, roleOptions],
  )

  const form = useForm({
    defaultValues: {
      name: member?.name ?? '',
      email: member?.email ?? '',
      mobileNumber: member ? nationalNumber(member.phoneNumber) : '',
      password: '',
      role: member?.role ?? 'operator',
    } satisfies MemberFormValues,
    validators: {
      onChange: schema,
      onSubmit: schema,
    },
    onSubmit: async ({ value }) => {
      setServerError(null)

      try {
        if (member) {
          const input = memberPatch(member, value)
          if (Object.keys(input).length === 0) {
            onOpenChange(false)
            return
          }
          await updateMember.mutateAsync({ userId: member.userId, input })
          toast.add({ type: 'success', title: 'User updated' })
        } else {
          await createMember.mutateAsync({
            name: value.name.trim(),
            email: value.email.trim(),
            phoneNumber: `+91${value.mobileNumber}`,
            password: value.password,
            role: value.role,
          })
          toast.add({ type: 'success', title: 'User added' })
        }
        onOpenChange(false)
      } catch (error) {
        const message = memberErrorMessage(
          error,
          member ? 'Could not update this user.' : 'Could not add this user.',
        )
        if (isMemberNotFound(error)) {
          void queryClient.invalidateQueries({
            queryKey: membersQueryKey(organizationId),
          })
          toast.add({ type: 'error', title: message })
          onOpenChange(false)
          return
        }
        setServerError(message)
      }
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        if (!next) setServerError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-h-[min(90dvh,40rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit user' : 'Add user'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update their name, contact details, or role.'
              : 'Create an account with a password and give them access to this cold storage.'}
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
              <p className="text-destructive text-sm" role="alert">
                {serverError}
              </p>
            ) : null}

            <form.Field name="name">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched ||
                    field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      autoComplete="name"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      aria-invalid={isInvalid}
                    />
                    {isInvalid ? (
                      <FieldError errors={field.state.meta.errors} />
                    ) : null}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="email">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched ||
                    field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="email"
                      autoComplete="email"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      aria-invalid={isInvalid}
                    />
                    {isInvalid ? (
                      <FieldError errors={field.state.meta.errors} />
                    ) : null}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="mobileNumber">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched ||
                    field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Mobile number</FieldLabel>
                    <InputGroup>
                      <InputGroupAddon>
                        <InputGroupText>+91</InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        id={field.name}
                        name={field.name}
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        placeholder="9876543210"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(
                            event.target.value.replace(/\D/g, '').slice(0, 10),
                          )
                        }
                        aria-invalid={isInvalid}
                      />
                    </InputGroup>
                    {isInvalid ? (
                      <FieldError errors={field.state.meta.errors} />
                    ) : null}
                  </Field>
                )
              }}
            </form.Field>

            {isEditing ? null : (
              <form.Field name="password">
                {(field) => {
                  const isInvalid =
                    (field.state.meta.isTouched ||
                      field.form.state.submissionAttempts > 0) &&
                    !field.state.meta.isValid

                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                      <InputGroup>
                        <InputGroupInput
                          id={field.name}
                          name={field.name}
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton
                            size="icon-xs"
                            aria-label={
                              showPassword ? 'Hide password' : 'Show password'
                            }
                            aria-pressed={showPassword}
                            onClick={() =>
                              setShowPassword((current) => !current)
                            }
                          >
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                          </InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                      <FieldDescription>
                        The owner sets this password. Share it with the user so
                        they can sign in.
                      </FieldDescription>
                      {isInvalid ? (
                        <FieldError errors={field.state.meta.errors} />
                      ) : null}
                    </Field>
                  )
                }}
              </form.Field>
            )}

            <form.Field name="role">
              {(field) => {
                const isInvalid =
                  (field.state.meta.isTouched ||
                    field.form.state.submissionAttempts > 0) &&
                  !field.state.meta.isValid
                const roleChanged =
                  isEditing && field.state.value !== member.role

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Role</FieldLabel>
                    <SearchableOptionCombobox
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onValueChange={(value) => {
                        if (value) field.handleChange(value)
                      }}
                      onBlur={field.handleBlur}
                      isInvalid={isInvalid}
                      placeholder="Choose a role"
                      popupSearchPlaceholder="Search roles"
                      emptyMessage="No roles found."
                      options={roleOptions}
                      sortedOptions={sortedRoleOptions}
                      search={roleSearch}
                      setSearch={setRoleSearch}
                      open={roleOpen}
                      setOpen={setRoleOpen}
                    />
                    {roleChanged ? (
                      <FieldDescription>
                        Changing their role signs them out of every session.
                      </FieldDescription>
                    ) : null}
                    {isInvalid ? (
                      <FieldError errors={field.state.meta.errors} />
                    ) : null}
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
                    {isPending ? (
                      <LoaderCircleIcon className="animate-spin" />
                    ) : null}
                    {isEditing
                      ? isPending
                        ? 'Saving…'
                        : 'Save changes'
                      : isPending
                        ? 'Adding…'
                        : 'Add user'}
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
