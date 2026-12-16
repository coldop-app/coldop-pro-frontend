import type { WorkspaceOption } from '@/features/owner/types.ts'

/** UI-only sentinel. Maps to API `organizationId: null` (company / owner mode). */
export const OWNER_WORKSPACE_ID = 'owner'

export const ownerWorkspace: WorkspaceOption = {
  id: OWNER_WORKSPACE_ID,
  name: 'Owner dashboard',
  plan: 'Company',
  mark: 'O',
}

export function storageMark(name: string) {
  const letter = name.trim().charAt(0)
  return letter ? letter.toUpperCase() : '?'
}
