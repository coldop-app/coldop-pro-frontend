import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/reports/transfer-stock')({
  component: TransferStockReportPage,
})

function TransferStockReportPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 bg-muted p-4">
      <h1 className="text-lg font-medium tracking-tight">Transfer stock</h1>
      <div aria-hidden className="bg-card min-h-64 flex-1 rounded-xl ring-1 ring-foreground/5" />
    </div>
  )
}
