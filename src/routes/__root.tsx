import { lazy, Suspense, useEffect } from 'react'
import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  Link,
  Outlet,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'

const Devtools = import.meta.env.DEV
  ? lazy(() => import('@/components/devtools.tsx'))
  : () => null

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: RootLayout,
  errorComponent: RootError,
  notFoundComponent: NotFound,
})

function RootLayout() {
  return (
    <>
      <Outlet />
      {import.meta.env.DEV ? (
        <Suspense fallback={null}>
          <Devtools />
        </Suspense>
      ) : null}
    </>
  )
}

function RootError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const queryErrorResetBoundary = useQueryErrorResetBoundary()

  useEffect(() => {
    queryErrorResetBoundary.reset()
  }, [queryErrorResetBoundary])

  return (
    <div>
      <p>{error instanceof Error ? error.message : String(error)}</p>
      <button
        type="button"
        onClick={() => {
          router.invalidate()
        }}
      >
        Retry
      </button>
    </div>
  )
}

function NotFound() {
  return (
    <div>
      <p>Page not found</p>
      <Link to="/">Go home</Link>
    </div>
  )
}
