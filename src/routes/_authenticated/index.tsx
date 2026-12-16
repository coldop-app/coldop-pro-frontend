import { createFileRoute, redirect } from '@tanstack/react-router'
import { isOwnerDashboardMode } from '@/stores/session-store.ts'

export const Route = createFileRoute('/_authenticated/')({
  beforeLoad: () => {
    if (isOwnerDashboardMode()) {
      throw redirect({ to: '/dashboard', replace: true })
    }
    throw redirect({ to: '/daybook', replace: true })
  },
})
