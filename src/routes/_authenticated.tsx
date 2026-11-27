import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { AppTopbar } from '@/components/layout/app-topbar'
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav'
import { isAuthenticated } from '@/stores/session-store.ts'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ location }) => {
    if (!isAuthenticated()) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
        replace: true,
      })
    }
  },
  component: AuthenticatedLayout,
})

function AuthenticatedLayout() {
  return (
    <div className="flex min-h-svh w-full flex-col">
      <AppTopbar />
      <div className="flex min-h-0 flex-1">
        <div className="hidden md:block">
          <AppSidebar />
        </div>
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
      <div className="md:hidden">
        <MobileBottomNav />
      </div>
    </div>
  )
}
