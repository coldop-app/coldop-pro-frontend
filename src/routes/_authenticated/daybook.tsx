import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/daybook')({
  component: DaybookPage,
})

function DaybookPage() {
  return <h1>Daybook page</h1>
}
