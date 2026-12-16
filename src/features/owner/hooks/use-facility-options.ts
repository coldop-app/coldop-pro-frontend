import { queryOptions, useQuery } from '@tanstack/react-query'
import { listFacilities } from '@/features/owner/api.ts'
import type { OwnerFacility, WorkspaceOption } from '@/features/owner/types.ts'
import {
  OWNER_WORKSPACE_ID,
  ownerWorkspace,
  storageMark,
} from '@/features/owner/workspace.ts'
import { ApiError } from '@/lib/api/client.ts'
import { useSessionStore } from '@/stores/session-store.ts'

function toWorkspace(facility: OwnerFacility): WorkspaceOption {
  return {
    id: facility.id,
    name: facility.name,
    plan: facility.status ? facility.plan : `${facility.plan} · Inactive`,
    mark: storageMark(facility.name),
  }
}

export function facilitiesQueryKey(userId: string) {
  return ['owner', 'facilities', userId] as const
}

export function facilitiesQueryOptions(userId: string) {
  return queryOptions({
    queryKey: facilitiesQueryKey(userId),
    queryFn: listFacilities,
    staleTime: 60_000,
  })
}

export function useFacilityOptions() {
  const userId = useSessionStore((session) => session.user?.id)
  const companyRole = useSessionStore((session) => session.user?.companyRole)
  const activeOrganizationId = useSessionStore(
    (session) => session.activeOrganizationId,
  )
  const isOwner = companyRole === 'owner'

  const query = useQuery({
    ...(userId
      ? facilitiesQueryOptions(userId)
      : {
          queryKey: ['owner', 'facilities', 'anonymous'] as const,
          queryFn: listFacilities,
          staleTime: 60_000,
        }),
    enabled: isOwner && Boolean(userId),
  })

  const storages = (query.data ?? []).map(toWorkspace)
  const options = isOwner ? [ownerWorkspace, ...storages] : storages

  const activeId =
    isOwner && activeOrganizationId === null
      ? OWNER_WORKSPACE_ID
      : (activeOrganizationId ?? '')

  const active =
    options.find((option) => option.id === activeId) ??
    (isOwner && activeOrganizationId === null
      ? ownerWorkspace
      : {
          id: activeId,
          name: 'Cold storage',
          plan: '',
          mark: '·',
        })

  let statusMessage: string | null = null
  if (isOwner && query.isPending) {
    statusMessage = 'Loading cold storages'
  } else if (isOwner && query.isError) {
    statusMessage =
      query.error instanceof ApiError
        ? query.error.message
        : 'Could not load cold storages'
  } else if (isOwner && storages.length === 0) {
    statusMessage = 'No cold storages'
  }

  return { options, active, statusMessage, isOwner }
}
