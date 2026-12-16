import { createFileRoute } from '@tanstack/react-router'
import { IncomingEditHistoryPage } from '@/features/incoming/components/incoming-edit-history-page'
import { incomingEditLogsQueryOptions } from '@/features/incoming/hooks/use-incoming-edit-logs'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/incoming/edit-history')({
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return
    void context.queryClient.prefetchInfiniteQuery(
      incomingEditLogsQueryOptions(activeOrganizationId),
    )
  },
  component: IncomingEditHistoryPage,
})
