import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { OutgoingReportPage } from '@/features/outgoing-report/components/outgoing-report-page'

export const Route = createFileRoute('/_authenticated/reports/outgoing')({
  component: OutgoingReportRoute,
})

function OutgoingReportRoute() {
  return (
    <PageContent className="w-full min-w-0">
      <OutgoingReportPage />
    </PageContent>
  )
}
