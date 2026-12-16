import { createFileRoute } from '@tanstack/react-router'
import { PageContent } from '@/components/layout/page-content'

export const Route = createFileRoute('/_authenticated/reports/transfer-stock')({
  component: TransferStockReportPage,
})

function TransferStockReportPage() {
  return (
    <PageContent className="bg-muted">
      <h1 className="text-lg font-medium tracking-tight">Transfer stock</h1>
      <div
        aria-hidden
        className="bg-card min-h-64 flex-1 rounded-xl ring-1 ring-foreground/5"
      />
    </PageContent>
  )
}