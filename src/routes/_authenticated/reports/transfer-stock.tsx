import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'
import { TransferStockReportPage } from '@/features/transfer-stock/components/transfer-stock-report-page'

export const Route = createFileRoute('/_authenticated/reports/transfer-stock')({
  component: TransferStockReportRoute,
})

function TransferStockReportRoute() {
  return (
    <PageContent className="bg-muted">
      <TransferStockReportPage />
    </PageContent>
  )
}
