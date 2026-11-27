import { lazy, Suspense } from 'react'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { NotFoundPage } from '@/components/not-found-page.tsx'
import { RouteErrorPage } from '@/components/route-error-page.tsx'
import { Toaster } from '@/components/ui/toast'

const Devtools = import.meta.env.DEV
  ? lazy(() => import('@/components/devtools.tsx'))
  : () => null

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: RootLayout,
  errorComponent: RouteErrorPage,
  notFoundComponent: NotFoundPage,
})

function RootLayout() {
  return (
    <Toaster>
      <Outlet />
      {import.meta.env.DEV ? (
        <Suspense fallback={null}>
          <Devtools />
        </Suspense>
      ) : null}
    </Toaster>
  )
}
