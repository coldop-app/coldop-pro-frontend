export type FarmerStorageLink = {
  _id: string
  farmerId?: string
  coldStorageId?: string
  linkedById?: string
  accountNumber: number
  name: string
  address: string
  mobileNumber: string
  isActive: boolean
  costPerBag: number
  rateUnit?: RateUnit
  createdAt?: string
  updatedAt?: string
}

export const rateUnits = ['bag', 'quintal', 'kg'] as const
export type RateUnit = (typeof rateUnits)[number]

export const ratePeriods = ['month', 'quarter', 'half_year', 'year'] as const
export type RatePeriod = (typeof ratePeriods)[number]

export const billingCycles = [
  'monthly',
  'quarterly',
  'half_yearly',
  'yearly',
  'on_outward',
  'on_inward',
] as const
export type BillingCycle = (typeof billingCycles)[number]

/** Form draft for one create-farmer billingTerms entry. */
export type FarmerBillingTermDraft = {
  commodityId: string
  rate: string
  rateUnit: RateUnit
  ratePeriod: RatePeriod
  billingCycle: BillingCycle
  /** ISO calendar date `YYYY-MM-DD`. */
  effectiveFrom: string
  /** ISO calendar date `YYYY-MM-DD`, or null/empty for an open rate. */
  effectiveTo: string | null
}

/** API body for one billingTerms entry on create farmer. */
export type CreateFarmerBillingTermInput = {
  commodityId: string
  rate: number
  rateUnit: RateUnit
  ratePeriod: RatePeriod
  billingCycle: BillingCycle
  effectiveFrom: string
  effectiveTo?: string | null
}

export type CreateFarmerInput = {
  organizationId: string
  localName: string
  phoneNumber: string
  accountNumber: string
  address: string
  openingBalance: number
  rate: number
  billingTerms?: CreateFarmerBillingTermInput[]
}

export type FarmerAccountStatus = 'active' | 'inactive' | 'closed'

export type FarmerListItem = {
  id: string
  localName: string
  accountNumber: string
  phoneNumber: string | null
  address: string
  status: FarmerAccountStatus
  createdAt: string
  rate: number | null
  rateUnit: RateUnit | null
}

export type FarmerPerson = {
  id: string
  name: string
  phoneNumber: string | null
  address: string
  createdAt: string
}

export type FarmerAccountDetails = {
  id: string
  organizationId: string
  farmerId: string
  localName: string
  accountNumber: string
  phoneNumber: string | null
  address: string
  status: FarmerAccountStatus
  createdAt: string
  farmer: FarmerPerson
  rate: number | null
  rateUnit: RateUnit | null
}

export type FarmerLedgerDetails = {
  id: string
  name: string
  normalBalance: 'debit' | 'credit'
  openingBalance: number
  openingBalanceSide: 'debit' | 'credit'
}

export type FarmerBillingTermDetails = {
  id: string
  farmerAccountId: string
  commodityId: string | null
  rate: number
  rateUnit: RateUnit
  ratePeriod: RatePeriod
  billingCycle: BillingCycle
  incomeLedgerId: string
  effectiveFrom: string
  effectiveTo: string | null
}

export type FarmerDetail = {
  id: string
  localName: string
  accountNumber: string
  phoneNumber: string | null
  address: string
  status: FarmerAccountStatus
  createdAt: string
  rate: number | null
  rateUnit: RateUnit | null
  billingTerms: FarmerBillingTermDetails[]
}

export type CreateFarmerResult = FarmerAccountDetails & {
  ledger: FarmerLedgerDetails
  billingTerms: FarmerBillingTermDetails[]
}
