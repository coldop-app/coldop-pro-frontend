import { useForm } from '@tanstack/react-form'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { EyeIcon, EyeOffIcon, LoaderCircleIcon } from 'lucide-react'
import { useState } from 'react'
import * as z from 'zod'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group'
import { toast } from '@/components/ui/toast'
import { useLogin } from '@/features/auth/hooks/use-login'

const formSchema = z.object({
  mobileNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
})

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()
  const { redirect } = useSearch({ from: '/_public/login' })
  const { mutateAsync: login, isPending } = useLogin()

  const form = useForm({
    defaultValues: {
      mobileNumber: '',
      password: '',
    },
    validators: {
      onChange: formSchema,
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const user = await login({
          phoneNumber: `+91${value.mobileNumber}`,
          password: value.password,
        })
        toast.add({ type: 'success', title: 'Signed in' })
        if (user.companyRole === 'owner') {
          await navigate({ to: '/dashboard' })
          return
        }
        await navigate({ href: redirect })
      } catch (error) {
        toast.add({
          type: 'error',
          title: error instanceof Error ? error.message : 'Login failed',
          priority: 'high',
        })
      }
    },
  })

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-left">
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <CardDescription>
            Sign in with your mobile number and password.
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

              <form.Field name="password">
                {(field) => {
                  const isInvalid =
                    (field.state.meta.isTouched ||
                      field.form.state.submissionAttempts > 0) &&
                    !field.state.meta.isValid

                  return (
                    <Field data-invalid={isInvalid}>
                      <div className="flex items-center">
                        <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                        <Link
                          to="/forgot-password"
                          className="ml-auto text-sm text-foreground underline-offset-4 hover:underline"
                        >
                          Forgot your password?
                        </Link>
                      </div>
                      <InputGroup>
                        <InputGroupInput
                          id={field.name}
                          name={field.name}
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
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
                            onClick={() => setShowPassword((current) => !current)}
                          >
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                          </InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                      {isInvalid ? (
                        <FieldError errors={field.state.meta.errors} />
                      ) : null}
                    </Field>
                  )
                }}
              </form.Field>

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
                      {isPending ? 'Signing in…' : 'Sign in'}
                    </Button>
                  )}
                </form.Subscribe>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
