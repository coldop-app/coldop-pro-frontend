import type {
  Chamber,
  ChamberNameInput,
  ChamberWithFloors,
  Charge,
  ColdStorageMember,
  ColdStoragePreferenceUpdate,
  ColdStoragePreferences,
  Commodity,
  CommodityDetails,
  CommodityNameInput,
  CommoditySize,
  CommodityVariety,
  CreateChargeInput,
  CreateMemberInput,
  CreateShedOptionInput,
  CreateStockFilterOptionInput,
  FacilityProfile,
  Floor,
  FloorInput,
  ShedOption,
  StockFilterOption,
  UpdateChamberInput,
  UpdateChargeInput,
  UpdateColdStorageInput,
  UpdateColdStoragePreferencesInput,
  UpdateCommodityInput,
  UpdateFloorInput,
  UpdateMemberInput,
  UpdateShedOptionInput,
  UpdateStockFilterOptionInput,
} from '@/features/settings/types.ts'
import { ApiError, api } from '@/lib/api/client.ts'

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

const facilityBase = '/api/v1/owner/facility'

export async function getFacilityProfile(
  organizationId: string,
): Promise<FacilityProfile> {
  const { data } = await api.get<FacilityProfile>(`${facilityBase}/profile`, {
    params: { organizationId },
  })
  return data
}

export async function updateFacilityProfile(
  organizationId: string,
  input: UpdateColdStorageInput,
): Promise<FacilityProfile> {
  const { data } = await api.patch<FacilityProfile>(`${facilityBase}/profile`, {
    organizationId,
    ...input,
  })
  return data
}

function chamberPath(chamberId?: string) {
  const base = `${facilityBase}/chambers`
  return chamberId ? `${base}/${encodeURIComponent(chamberId)}` : base
}

function floorPath(chamberId: string, floorId?: string) {
  const base = `${chamberPath(chamberId)}/floors`
  return floorId ? `${base}/${encodeURIComponent(floorId)}` : base
}

export async function createChamber(
  organizationId: string,
  input: ChamberNameInput,
): Promise<Chamber> {
  const { data } = await api.post<Chamber>(chamberPath(), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateChamber(
  organizationId: string,
  chamberId: string,
  input: UpdateChamberInput,
): Promise<Chamber> {
  const { data } = await api.patch<Chamber>(chamberPath(chamberId), {
    organizationId,
    ...input,
  })
  return data
}

export async function deleteChamber(
  organizationId: string,
  chamberId: string,
): Promise<void> {
  await api.delete(chamberPath(chamberId), {
    params: { organizationId },
  })
}

export async function createFloor(
  organizationId: string,
  chamberId: string,
  input: FloorInput,
): Promise<Floor> {
  const { data } = await api.post<Floor>(floorPath(chamberId), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateFloor(
  organizationId: string,
  chamberId: string,
  floorId: string,
  input: UpdateFloorInput,
): Promise<Floor> {
  const { data } = await api.patch<Floor>(floorPath(chamberId, floorId), {
    organizationId,
    ...input,
  })
  return data
}

export async function deleteFloor(
  organizationId: string,
  chamberId: string,
  floorId: string,
): Promise<void> {
  await api.delete(floorPath(chamberId, floorId), {
    params: { organizationId },
  })
}

export async function listChambersWithFloors(
  organizationId: string,
): Promise<ChamberWithFloors[]> {
  const { data } = await api.get<Array<Chamber & { floors: Floor[] }>>(
    `${facilityBase}/storage-layout`,
    { params: { organizationId } },
  )
  return data.map(({ floors, ...chamber }) => ({ chamber, floors }))
}

export async function getColdStoragePreferences(
  organizationId: string,
): Promise<ColdStoragePreferences | null> {
  try {
    const { data } = await api.get<ColdStoragePreferences>(
      `${facilityBase}/preferences`,
      { params: { organizationId } },
    )
    return data
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

export async function updateColdStoragePreferences(
  organizationId: string,
  input: UpdateColdStoragePreferencesInput,
): Promise<ColdStoragePreferenceUpdate> {
  const { data } = await api.patch<ColdStoragePreferenceUpdate>(
    `${facilityBase}/preferences`,
    { organizationId, ...input },
  )
  return data
}

function stockFilterOptionPath(optionId?: string) {
  const base = `${facilityBase}/preferences/stock-filter-options`
  return optionId ? `${base}/${encodeURIComponent(optionId)}` : base
}

export async function createStockFilterOption(
  organizationId: string,
  input: CreateStockFilterOptionInput,
): Promise<StockFilterOption> {
  const { data } = await api.post<StockFilterOption>(stockFilterOptionPath(), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateStockFilterOption(
  organizationId: string,
  optionId: string,
  input: UpdateStockFilterOptionInput,
): Promise<StockFilterOption> {
  const { data } = await api.patch<StockFilterOption>(
    stockFilterOptionPath(optionId),
    { organizationId, ...input },
  )
  return data
}

export async function deleteStockFilterOption(
  organizationId: string,
  optionId: string,
): Promise<void> {
  await api.delete(stockFilterOptionPath(optionId), {
    params: { organizationId },
  })
}

function shedOptionPath(optionId?: string) {
  const base = `${facilityBase}/preferences/shed-options`
  return optionId ? `${base}/${encodeURIComponent(optionId)}` : base
}

export async function createShedOption(
  organizationId: string,
  input: CreateShedOptionInput,
): Promise<ShedOption> {
  const { data } = await api.post<ShedOption>(shedOptionPath(), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateShedOption(
  organizationId: string,
  optionId: string,
  input: UpdateShedOptionInput,
): Promise<ShedOption> {
  const { data } = await api.patch<ShedOption>(shedOptionPath(optionId), {
    organizationId,
    ...input,
  })
  return data
}

export async function deleteShedOption(
  organizationId: string,
  optionId: string,
): Promise<void> {
  await api.delete(shedOptionPath(optionId), {
    params: { organizationId },
  })
}

function commodityPath(commodityId?: string) {
  const base = `${facilityBase}/commodities`
  return commodityId ? `${base}/${encodeURIComponent(commodityId)}` : base
}

function varietyPath(commodityId: string, varietyId?: string) {
  const base = `${commodityPath(commodityId)}/varieties`
  return varietyId ? `${base}/${encodeURIComponent(varietyId)}` : base
}

function sizePath(commodityId: string, sizeId?: string) {
  const base = `${commodityPath(commodityId)}/sizes`
  return sizeId ? `${base}/${encodeURIComponent(sizeId)}` : base
}

export async function listCommodities(
  organizationId: string,
): Promise<Commodity[]> {
  const { data } = await api.get<Commodity[]>(commodityPath(), {
    params: { organizationId },
  })
  return data
}

export async function createCommodity(
  organizationId: string,
  input: CommodityNameInput,
): Promise<CommodityDetails> {
  const { data } = await api.post<CommodityDetails>(commodityPath(), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateCommodity(
  organizationId: string,
  commodityId: string,
  input: UpdateCommodityInput,
): Promise<CommodityDetails> {
  const { data } = await api.patch<CommodityDetails>(
    commodityPath(commodityId),
    { organizationId, ...input },
  )
  return data
}

export async function deleteCommodity(
  organizationId: string,
  commodityId: string,
): Promise<void> {
  await api.delete(commodityPath(commodityId), {
    params: { organizationId },
  })
}

export async function createCommodityVariety(
  organizationId: string,
  commodityId: string,
  input: CommodityNameInput,
): Promise<CommodityVariety> {
  const { data } = await api.post<CommodityVariety>(varietyPath(commodityId), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateCommodityVariety(
  organizationId: string,
  commodityId: string,
  varietyId: string,
  input: UpdateCommodityInput,
): Promise<CommodityVariety> {
  const { data } = await api.patch<CommodityVariety>(
    varietyPath(commodityId, varietyId),
    { organizationId, ...input },
  )
  return data
}

export async function deleteCommodityVariety(
  organizationId: string,
  commodityId: string,
  varietyId: string,
): Promise<void> {
  await api.delete(varietyPath(commodityId, varietyId), {
    params: { organizationId },
  })
}

export async function createCommoditySize(
  organizationId: string,
  commodityId: string,
  input: CommodityNameInput,
): Promise<CommoditySize> {
  const { data } = await api.post<CommoditySize>(sizePath(commodityId), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateCommoditySize(
  organizationId: string,
  commodityId: string,
  sizeId: string,
  input: UpdateCommodityInput,
): Promise<CommoditySize> {
  const { data } = await api.patch<CommoditySize>(
    sizePath(commodityId, sizeId),
    { organizationId, ...input },
  )
  return data
}

export async function deleteCommoditySize(
  organizationId: string,
  commodityId: string,
  sizeId: string,
): Promise<void> {
  await api.delete(sizePath(commodityId, sizeId), {
    params: { organizationId },
  })
}

function chargePath(chargeId?: string) {
  const base = `${facilityBase}/charges`
  return chargeId ? `${base}/${encodeURIComponent(chargeId)}` : base
}

export async function listCharges(organizationId: string): Promise<Charge[]> {
  const { data } = await api.get<Charge[]>(chargePath(), {
    params: { organizationId },
  })
  return data
}

export async function createCharge(
  organizationId: string,
  input: CreateChargeInput,
): Promise<Charge> {
  const { data } = await api.post<Charge>(chargePath(), {
    organizationId,
    ...input,
  })
  return data
}

export async function updateCharge(
  organizationId: string,
  chargeId: string,
  input: UpdateChargeInput,
): Promise<Charge> {
  const { data } = await api.patch<Charge>(chargePath(chargeId), {
    organizationId,
    ...input,
  })
  return data
}

export async function deleteCharge(
  organizationId: string,
  chargeId: string,
): Promise<void> {
  await api.delete(chargePath(chargeId), {
    params: { organizationId },
  })
}
