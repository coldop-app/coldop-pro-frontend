import type {
  CreateFarmerInput,
  CreateFarmerResult,
  FarmerDetail,
  FarmerListItem,
} from '@/features/people/types'
import { api } from '@/lib/api/client'

const farmersPath = '/api/v1/owner/facility/farmers'

export async function listFarmers(
  organizationId: string,
): Promise<FarmerListItem[]> {
  const { data } = await api.get<FarmerListItem[]>(farmersPath, {
    params: { organizationId },
  })
  return data
}

export async function getFarmer(
  organizationId: string,
  farmerAccountId: string,
): Promise<FarmerDetail> {
  const { data } = await api.get<FarmerDetail>(
    `${farmersPath}/${farmerAccountId}`,
    { params: { organizationId } },
  )
  return data
}

export async function createFarmer(
  input: CreateFarmerInput,
): Promise<CreateFarmerResult> {
  const { data } = await api.post<CreateFarmerResult>(farmersPath, input)
  return data
}
