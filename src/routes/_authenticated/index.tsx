import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/')({
  component: ProtectedPage,
})

function ProtectedPage() {
  return <h1>protected</h1>
}
