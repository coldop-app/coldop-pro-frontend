import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createMember,
  deleteMember,
  listMembers,
  updateMember,
} from '@/features/settings/api.ts'
import type {
  ColdStorageMember,
  CreateMemberInput,
  UpdateMemberInput,
} from '@/features/settings/types.ts'

export function membersQueryKey(organizationId: string) {
  return ['settings', 'members', organizationId] as const
}

function useUpdateMemberList(organizationId: string) {
  const queryClient = useQueryClient()

  return (update: (members: ColdStorageMember[]) => ColdStorageMember[]) => {
    queryClient.setQueryData<ColdStorageMember[]>(
      membersQueryKey(organizationId),
      (current) => (current ? update(current) : current),
    )
  }
}

export function facilityMembersQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: membersQueryKey(organizationId),
    queryFn: () => listMembers(organizationId),
    staleTime: 60_000,
  })
}

export function useFacilityMembers(organizationId: string | null) {
  return useQuery({
    ...facilityMembersQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useCreateFacilityMember(organizationId: string) {
  const updateList = useUpdateMemberList(organizationId)

  return useMutation({
    mutationFn: (input: CreateMemberInput) => createMember(organizationId, input),
    onSuccess: (member) => {
      updateList((members) => [...members, member])
    },
  })
}

export function useUpdateFacilityMember(organizationId: string) {
  const updateList = useUpdateMemberList(organizationId)

  return useMutation({
    mutationFn: ({
      userId,
      input,
    }: {
      userId: string
      input: UpdateMemberInput
    }) => updateMember(organizationId, userId, input),
    onSuccess: (member) => {
      updateList((members) =>
        members.map((item) => (item.userId === member.userId ? member : item)),
      )
    },
  })
}

export function useDeleteFacilityMember(organizationId: string) {
  const updateList = useUpdateMemberList(organizationId)

  return useMutation({
    mutationFn: (userId: string) => deleteMember(organizationId, userId),
    onSuccess: (_result, userId) => {
      updateList((members) => members.filter((item) => item.userId !== userId))
    },
  })
}
