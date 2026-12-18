import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { requireShedAccess } from '@/features/shed/route-guard'

export const Route = createFileRoute('/_authenticated/shed/direct-new')({
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  component: DirectEntryStubRoute,
})

function DirectEntryStubRoute() {
  return (
    <PageContent>
      <h1 className="text-lg font-medium">Direct Entry</h1>
      <p className="text-muted-foreground text-sm">Coming soon.</p>
    </PageContent>
  )
}
