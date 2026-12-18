import { createFileRoute } from '@tanstack/react-router'
import { StorageToShedEditHistoryPage } from '@/features/shed/components/storage-to-shed-edit-history-page'
import { storageToShedEditLogsQueryOptions } from '@/features/shed/hooks/use-storage-to-shed-edit-logs'
import { requireShedAccess } from '@/features/shed/route-guard'
import { useSessionStore } from '@/stores/session-store'

export const Route = createFileRoute('/_authenticated/shed/edit-history')({
  beforeLoad: ({ context }) => requireShedAccess(context.queryClient),
  loader: ({ context }) => {
    const { activeOrganizationId } = useSessionStore.getState()
    if (!activeOrganizationId) return
    void context.queryClient.prefetchInfiniteQuery(
      storageToShedEditLogsQueryOptions(activeOrganizationId),
    )
  },
  component: StorageToShedEditHistoryPage,
})
