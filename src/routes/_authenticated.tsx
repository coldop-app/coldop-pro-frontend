import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { AppTopbar } from '@/components/layout/app-topbar'
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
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
    <SidebarProvider className="max-md:h-dvh max-md:min-h-dvh max-md:overflow-hidden">
      <AppSidebar />
      <SidebarInset className="max-md:min-h-0 max-md:overflow-hidden">
        <AppTopbar />
        <div
          data-app-scroll=""
          className="mx-auto min-h-0 w-full max-w-7xl flex-1 max-md:overflow-y-auto max-md:overscroll-y-contain"
        >
          <Outlet />
          <div aria-hidden className="h-(--mobile-tab-bar-clearance) shrink-0 md:hidden" />
        </div>
        <div className="md:hidden">
          <MobileBottomNav />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
