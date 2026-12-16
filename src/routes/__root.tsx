import { lazy, Suspense } from 'react'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import type { QueryClient } from '@tanstack/react-query'
import { NotFoundPage } from '@/components/not-found-page.tsx'
import { RouteErrorPage } from '@/components/route-error-page.tsx'
import { Toaster } from '@/components/ui/toast'
import { TooltipProvider } from '@/components/ui/tooltip'

const devtoolsEnabled =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEVTOOLS === 'true'

const Devtools = devtoolsEnabled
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
    <TooltipProvider>
      <Toaster>
        <Outlet />
        {devtoolsEnabled ? (
          <Suspense fallback={null}>
            <Devtools />
          </Suspense>
        ) : null}
      </Toaster>
    </TooltipProvider>
  )
}
