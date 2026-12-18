import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { requireShedAccess } from '@/features/shed/route-guard'

export const Route = createFileRoute('/_authenticated/reports/shed-dispatch')({
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  component: ShedDispatchReportRoute,
})

function ShedDispatchReportRoute() {
  return (
    <PageContent className="w-full min-w-0">
      <h1 className="text-lg font-medium">Dispatch Report</h1>
      <p className="text-muted-foreground text-sm">Coming soon.</p>
    </PageContent>
  )
}
