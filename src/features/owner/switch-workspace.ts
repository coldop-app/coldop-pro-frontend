import { setActiveFacility } from '@/features/owner/api.ts'
import { OWNER_WORKSPACE_ID } from '@/features/owner/workspace.ts'
import { refreshSession } from '@/features/auth/session.ts'
import { queryClient } from '@/lib/query-client.ts'

export type WorkspaceMode = 'owner' | 'facility'

/**
 * Update the server active facility first, then refresh local session from get-session.
 * Throws on failure so the UI keeps the previous selection.
 */
export async function switchWorkspace(id: string): Promise<WorkspaceMode> {
  const organizationId = id === OWNER_WORKSPACE_ID ? null : id
  await setActiveFacility(organizationId)
  await refreshSession()

  void queryClient.invalidateQueries({ queryKey: ['owner', 'facilities'] })

  return organizationId === null ? 'owner' : 'facility'
}
