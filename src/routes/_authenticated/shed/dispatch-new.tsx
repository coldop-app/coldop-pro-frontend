import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { requireShedAccess } from '@/features/shed/route-guard'

export const Route = createFileRoute('/_authenticated/shed/dispatch-new')({
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  component: DispatchStubRoute,
})

function DispatchStubRoute() {
  return (
    <PageContent>
      <h1 className="text-lg font-medium">Dispatch</h1>
      <p className="text-muted-foreground text-sm">Coming soon.</p>
    </PageContent>
  )
}
