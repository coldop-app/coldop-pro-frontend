import type {
  ColdStorageMember,
  CreateMemberInput,
  UpdateMemberInput,
} from '@/features/settings/types.ts'
import { api } from '@/lib/api/client.ts'

export async function listMembers(
  organizationId: string,
): Promise<ColdStorageMember[]> {
  const { data } = await api.get<ColdStorageMember[]>('/api/v1/owner/members', {
    params: { organizationId },
  })
  return data
}

export async function createMember(
  organizationId: string,
  input: CreateMemberInput,
): Promise<ColdStorageMember> {
  const { data } = await api.post<ColdStorageMember>('/api/v1/owner/users', {
    name: input.name,
    email: input.email,
    phoneNumber: input.phoneNumber,
    password: input.password,
    memberships: [{ organizationId, role: input.role }],
  })
  return data
}

export async function updateMember(
  organizationId: string,
  userId: string,
  input: UpdateMemberInput,
): Promise<ColdStorageMember> {
  const { data } = await api.patch<ColdStorageMember>(
    `/api/v1/owner/users/${encodeURIComponent(userId)}`,
    { organizationId, ...input },
  )
  return data
}

export async function deleteMember(
  organizationId: string,
  userId: string,
): Promise<void> {
  await api.delete(`/api/v1/owner/users/${encodeURIComponent(userId)}`, {
    data: { organizationId },
  })
}
