import { createFileRoute } from '@tanstack/react-router'
import { OutgoingEditHistoryPage } from '@/features/outgoing/components/outgoing-edit-history-page'
import { outgoingEditLogsQueryOptions } from '@/features/outgoing/hooks/use-outgoing-edit-logs'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/outgoing/edit-history')({
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return
    void context.queryClient.prefetchInfiniteQuery(
      outgoingEditLogsQueryOptions(activeOrganizationId),
    )
  },
  component: OutgoingEditHistoryPage,
})
