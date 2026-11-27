import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { LoaderCircleIcon } from 'lucide-react'
import { useState } from 'react'
import * as z from 'zod'
import { BrandMark } from '@/components/brand-mark'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { toast } from '@/components/ui/toast'
import { useRequestPasswordReset } from '@/features/auth/hooks/use-request-password-reset'

const formSchema = z.object({
  mobileNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
})

export function ForgotPasswordForm() {
  const [notice, setNotice] = useState<string>()
  const { mutateAsync: requestReset, isPending } = useRequestPasswordReset()

  const form = useForm({
    defaultValues: {
      mobileNumber: '',
    },
    validators: {
      onChange: formSchema,
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const result = await requestReset({
          phoneNumber: `+91${value.mobileNumber}`,
        })
        setNotice(result.message)
      } catch (error) {
        setNotice(undefined)
        toast.add({
          type: 'error',
          title: error instanceof Error ? error.message : 'Could not send the reset link',
          priority: 'high',
        })
      }
    },
  })

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">

      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Forgot password</CardTitle>
          <CardDescription>
            We will email a reset link to the address on this number.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault()
              event.stopPropagation()
              void form.handleSubmit()
            }}
          >
            <FieldGroup>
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
                          autoComplete="username"
                          placeholder="9876543210"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => {
                            setNotice(undefined)
                            field.handleChange(
                              event.target.value.replace(/\D/g, '').slice(0, 10),
                            )
                          }}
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

              {notice ? (
                <p className="text-sm text-foreground" role="status">
                  {notice}
                </p>
              ) : null}

              <Field>
                <form.Subscribe selector={(state) => state.canSubmit}>
                  {(canSubmit) => (
                    <Button
                      type="submit"
                      className="w-full"
                      disabled={!canSubmit || isPending}
                    >
                      {isPending ? (
                        <LoaderCircleIcon className="animate-spin" />
                      ) : null}
                      {isPending ? 'Sending…' : 'Send reset link'}
                    </Button>
                  )}
                </form.Subscribe>
              </Field>

              <p className="text-center text-sm">
                <Link
                  to="/login"
                  search={{ redirect: '/daybook' }}
                  className="text-foreground underline-offset-4 hover:underline"
                >
                  Back to sign in
                </Link>
              </p>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
