import { createFileRoute } from '@tanstack/react-router'
import { ShedDaybookPage } from '@/features/shed-daybook/components/shed-daybook-page'
import { requireShedAccess } from '@/features/shed/route-guard'

export const Route = createFileRoute('/_authenticated/shed/')({
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  component: ShedDaybookPage,
})
