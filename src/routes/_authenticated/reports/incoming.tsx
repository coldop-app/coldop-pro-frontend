import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { IncomingReportPage } from '@/features/incoming-report/components/incoming-report-page'

export const Route = createFileRoute('/_authenticated/reports/incoming')({
  component: IncomingReportRoute,
})

function IncomingReportRoute() {
  return (
    <PageContent className="w-full min-w-0">
      <IncomingReportPage />
    </PageContent>
  )
}
