import { api } from '@/lib/api/client.ts'
import type { OwnerFacility } from '@/features/owner/types.ts'

export async function listFacilities(): Promise<OwnerFacility[]> {
  const { data } = await api.get<OwnerFacility[]>('/api/v1/owner/facilities')
  return data
}

export async function setActiveFacility(
  organizationId: string | null,
): Promise<void> {
  await api.post('/api/v1/owner/active-facility', { organizationId })
}
