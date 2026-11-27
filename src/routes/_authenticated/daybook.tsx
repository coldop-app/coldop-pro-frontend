import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/daybook')({
  component: DaybookPage,
})

function DaybookPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 bg-muted p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div aria-hidden className="bg-card h-36 rounded-xl ring-1 ring-foreground/5" />
        <div aria-hidden className="bg-card h-36 rounded-xl ring-1 ring-foreground/5" />
        <div aria-hidden className="bg-card h-36 rounded-xl ring-1 ring-foreground/5" />
      </div>
      <div aria-hidden className="bg-card min-h-64 flex-1 rounded-xl ring-1 ring-foreground/5" />
    </div>
  )
}
