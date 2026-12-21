export const facilityRoles = ['owner', 'admin', 'operator', 'viewer'] as const

export type FacilityRole = (typeof facilityRoles)[number]

/** Roles an owner can assign when creating/editing staff. */
export const assignableFacilityRoles = ['admin', 'operator', 'viewer'] as const

export type AssignableFacilityRole = (typeof assignableFacilityRoles)[number]

export const assignableFacilityRoleOptions: {
  value: AssignableFacilityRole
  label: string
}[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'operator', label: 'Operator' },
  { value: 'viewer', label: 'Viewer' },
]

export type ColdStorageMember = {
  id: string
  userId: string
  role: string
  createdAt: string
  name: string
  email: string
  phoneNumber: string
  banned: boolean | null
}

export type CreateMemberInput = {
  name: string
  email: string
  phoneNumber: string
  password: string
  role: string
}

export type UpdateMemberInput = {
  name?: string
  email?: string
  phoneNumber?: string
  role?: string
}

export function isOwnerRole(role: string) {
  return role.split(',').some((part) => part.trim() === 'owner')
}

export function isAssignableFacilityRole(
  role: string,
): role is AssignableFacilityRole {
  return assignableFacilityRoles.some((known) => known === role)
}

export const coldStoragePlans = ['BASE', 'PRO', 'ENTERPRISE'] as const

export type ColdStoragePlan = (typeof coldStoragePlans)[number]

export const coldStorageFeatures = ['FINANCES', 'SHED', 'RBAC'] as const

export type ColdStorageFeature = (typeof coldStorageFeatures)[number]

export type UpdateColdStorageInput = {
  name?: string
  logo?: string | null
  address?: string
  capacity?: number
}

export type Chamber = {
  id: string
  organizationId: string
  name: string | null
  active: boolean
  createdAt: string
}

export type Floor = {
  id: string
  chamberId: string
  name: string | null
  active: boolean
  capacity: number
  createdAt: string
}

export type ChamberWithFloors = {
  chamber: Chamber
  floors: Floor[]
}

export type ChamberNameInput = {
  name: string
}

export type UpdateChamberInput = {
  name?: string
}

export type FloorInput = {
  name: string
  capacity: number
}

export type UpdateFloorInput = {
  name?: string
  capacity?: number
}

export type FacilityProfile = {
  id: string
  name: string
  slug: string
  logo: string | null
  address: string
  capacity: number
  plan: ColdStoragePlan
  status: boolean
  isPaid: boolean
  enabledFeatures: ColdStorageFeature[]
  potatoTradingEnabled: boolean
  companyId: string
  companyColdStorageCount: number
  createdAt: string
}

export type StockFilterOption = {
  id: string
  organizationId: string
  label: string
  active: boolean
  createdAt: string
}

export type ShedOption = {
  id: string
  organizationId: string
  name: string
  active: boolean
  createdAt: string
}

export type ColdStoragePreferences = {
  organizationId: string
  stockFilterEnabled: boolean
  shedEnabled: boolean
  customMarkaEnabled: boolean
  markaFormat: string | null
  configureFarmerBilling: boolean
  enableWeightTracking: boolean
  updatedAt: string
  stockFilterOptions: StockFilterOption[]
  shedOptions: ShedOption[]
}

export type ColdStoragePreferenceUpdate = Omit<
  ColdStoragePreferences,
  'stockFilterOptions' | 'shedOptions'
>

export type UpdateColdStoragePreferencesInput = {
  stockFilterEnabled?: boolean
  shedEnabled?: boolean
  customMarkaEnabled?: boolean
  markaFormat?: string | null
  configureFarmerBilling?: boolean
  enableWeightTracking?: boolean
}

export type CreateStockFilterOptionInput = {
  label: string
}

export type UpdateStockFilterOptionInput = {
  label?: string
  active?: boolean
}

export type CreateShedOptionInput = {
  name: string
}

export type UpdateShedOptionInput = {
  name?: string
  active?: boolean
}

export type CommodityVariety = {
  id: string
  commodityId: string
  name: string
  active: boolean
  createdAt: string
}

export type CommoditySize = {
  id: string
  commodityId: string
  name: string
  active: boolean
  createdAt: string
}

export type CommodityDetails = {
  id: string
  organizationId: string
  name: string
  active: boolean
  createdAt: string
}

export type Commodity = CommodityDetails & {
  varieties: CommodityVariety[]
  sizes: CommoditySize[]
}

export type CommodityNameInput = {
  name: string
}

export type UpdateCommodityInput = {
  name?: string
  active?: boolean
}

export const chargeStatuses = ['active', 'inactive'] as const

export type ChargeStatus = (typeof chargeStatuses)[number]

export const chargeCategories = ['INCOMING', 'OUTGOING', 'SHED'] as const

export type ChargeCategory =
  | (typeof chargeCategories)[number]
  | 'POTATO_TRADING'
  | 'FARMER_BILLING'

export const chargeCategoryLabels: Record<ChargeCategory, string> = {
  INCOMING: 'Incoming',
  OUTGOING: 'Outgoing',
  SHED: 'Shed',
  POTATO_TRADING: 'Potato trading (legacy)',
  FARMER_BILLING: 'Farmer Billing (legacy)',
}

export const chargeRateUnits = ['bag', 'kg', 'flat'] as const

export type ChargeRateUnit = (typeof chargeRateUnits)[number]

export const chargeRateUnitLabels: Record<ChargeRateUnit, string> = {
  bag: 'Per bag',
  kg: 'Per kg',
  flat: 'Flat',
}

export type Charge = {
  id: string
  organizationId: string
  activity: string
  category: ChargeCategory
  rate: number
  rateUnit: ChargeRateUnit
  status: ChargeStatus
  incomeLedgerId: string | null
  createdAt: string
}

export type ManageableChargeCategory = Exclude<
  ChargeCategory,
  'FARMER_BILLING' | 'POTATO_TRADING'
>

export type CreateChargeInput = {
  activity: string
  category: ManageableChargeCategory
  rate: number
  rateUnit?: ChargeRateUnit
  status?: ChargeStatus
}

export type UpdateChargeInput = {
  activity?: string
  category?: ManageableChargeCategory
  rate?: number
  rateUnit?: ChargeRateUnit
  status?: ChargeStatus
  applyRateToPastEntries?: boolean
}
