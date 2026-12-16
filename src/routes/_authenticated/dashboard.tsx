import { createFileRoute, redirect } from '@tanstack/react-router'
import {
  isCompanyOwner,
  isOwnerDashboardMode,
} from '@/stores/session-store.ts'

export const Route = createFileRoute('/_authenticated/dashboard')({
  beforeLoad: () => {
    if (!isCompanyOwner()) {
      throw redirect({ to: '/daybook', replace: true })
    }
    if (!isOwnerDashboardMode()) {
      throw redirect({ to: '/daybook', replace: true })
    }
  },
  component: OwnerDashboardPage,
})

function OwnerDashboardPage() {
  return (
    <div className="flex flex-col gap-2 p-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        Owner dashboard
      </h1>
      <p className="text-muted-foreground text-sm">
        Company overview. Use the cold storage switcher to open a facility.
      </p>
    </div>
  )
}
