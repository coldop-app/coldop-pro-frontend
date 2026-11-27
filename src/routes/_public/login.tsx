import { createFileRoute, redirect } from '@tanstack/react-router'
import { LoginForm } from '@/features/auth/components/login-form'
import { isAuthenticated } from '@/stores/session-store.ts'

type LoginSearch = {
  redirect: string
}

export const Route = createFileRoute('/_public/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : '/daybook',
  }),
  beforeLoad: ({ search }) => {
    if (isAuthenticated()) {
      throw redirect({ href: search.redirect, replace: true })
    }
  },
  component: LoginPage,
})

function LoginPage() {
  return <LoginForm />
}
