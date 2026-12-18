import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { TransferStockReportPage } from '@/features/transfer-stock-report/components/transfer-stock-report-page'

export const Route = createFileRoute('/_authenticated/reports/transfer-stock')({
  component: TransferStockReportRoute,
})

function TransferStockReportRoute() {
  return (
    <PageContent className="w-full min-w-0">
      <TransferStockReportPage />
    </PageContent>
  )
}
