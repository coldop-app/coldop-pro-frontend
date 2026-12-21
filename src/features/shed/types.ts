import type * as z from 'zod'

import { shedFormSchema } from '@/features/shed/schemas/shed-form-schema'

export type ShedFormValues = z.infer<typeof shedFormSchema>

export type ShedUiIncomingLot = {
  id: string
  sizeId: string
  sizeLabel: string
  /** Bags still available on this lot. */
  currentQuantity: number
  /** Original bags when the lot was created (for matrix color coding). */
  initialQuantity: number
  currentWeight: number | null
  initialWeight: number | null
  chamberId: string | null
  floorId: string | null
  row: string | null
  locationLabel: string
}

export type ShedUiIncomingPass = {
  id: string
  gatePassNo: number
  date: string
  varietyId: string | null
  varietyLabel: string
  stockFilterOptionId: string | null
  stockFilterLabel: string | null
  manualParchiNumber?: string | null
  lots: ShedUiIncomingLot[]
}

export type ShedUiAllocation = {
  key: string
  pass: ShedUiIncomingPass
  lot: ShedUiIncomingLot
  quantity: number
}

export type GatePassStatus = 'posted' | 'voided'
export type ChargeRateUnit = 'bag' | 'kg' | 'flat'

export type StorageToShedLotDetails = {
  id: string
  sourceIncomingGatePassLotId: string
  commoditySizeId: string
  sizeLabel: string
  initialQuantity: number
  currentQuantity: number
  initialWeight: number | null
  currentWeight: number | null
  sourceBalanceAfter: number
  lotNumber: string | null
}

export type StorageToShedChargeLineDetails = {
  id: string
  chargeId: string
  activity: string
  rate: number
  rateUnit: ChargeRateUnit
  quantity: number
  amount: number
  labourThekedarLedgerId: string
  thekedarName: string
  journalVoucherId: string
  recoveryJournalVoucherId: string | null
  recoveredFromFarmer: boolean
}

/** Card/list summary for daybook and list views. */
export type StorageToShedSummary = {
  id: string
  organizationId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  entryDate: string
  displayDate: string
  remarks: string | null
  status: GatePassStatus
  farmerAccountId: string
  farmerName: string
  accountNumber: string
  farmerPhone: string | null
  farmerAddress: string
  commodityId: string
  commodityLabel: string
  varietyId: string
  varietyLabel: string
  stockFilterOptionId: string | null
  stockFilterLabel: string | null
  shedOptionId: string
  shedOptionLabel: string
  createdByName: string
  totalBags: number
  totalWeight: number | null
  labourAmount: number
  labourRecoveredAmount: number
  voidedAt: string | null
  voidedReason: string | null
  lots: StorageToShedLotDetails[]
}

/** Full details including charge lines. */
export type StorageToShedDetails = StorageToShedSummary & {
  chargeLines: StorageToShedChargeLineDetails[]
}

export type NextStorageToShedNumber = {
  gatePassNumber: number
}

export type CreateStorageToShedLotInput = {
  sourceIncomingGatePassLotId: string
  quantity: number
}

/** POST body for `/storage-to-shed` (without `organizationId`, added by the API client). */
export type CreateStorageToShedInput = {
  farmerAccountId: string
  commodityId: string
  stockFilterOptionId?: string | null
  shedOptionId: string
  entryDate: string
  manualParchiNumber?: string | null
  remarks?: string | null
  lots: CreateStorageToShedLotInput[]
  charges?: { chargeId: string; labourThekedarLedgerId: string }[]
  recoverChargeIds?: string[]
}

/** PATCH body — same shape as create; farmer must match the existing pass. */
export type UpdateStorageToShedInput = CreateStorageToShedInput

export type VoidStorageToShedInput = {
  reason?: string
}

export type StorageToShedEditChange = {
  path: string
  from: unknown
  to: unknown
}

export type StorageToShedEditLogEntry = {
  id: string
  organizationId: string
  storageToShedId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  entryDate: string
  farmerName: string
  actorUserId: string
  actorName: string
  ipAddress: string | null
  userAgent: string | null
  changes: StorageToShedEditChange[]
  createdAt: string
}

export type StorageToShedEditLogPage = {
  items: StorageToShedEditLogEntry[]
  nextCursor: string | null
}

export type ListStorageToShedEditLogsParams = {
  storageToShedId?: string
  limit?: number
}

// --- Direct Entry to Shed ---

export type DirectEntryToShedLotDetails = {
  id: string
  commoditySizeId: string
  sizeLabel: string
  initialQuantity: number
  currentQuantity: number
  initialWeight: number | null
  currentWeight: number | null
  lotNumber: string | null
}

export type DirectEntryToShedChargeLineDetails = {
  id: string
  chargeId: string
  activity: string
  rate: number
  rateUnit: ChargeRateUnit
  quantity: number
  amount: number
  labourThekedarLedgerId: string
  thekedarName: string
  journalVoucherId: string
  recoveryJournalVoucherId: string | null
  recoveredFromFarmer: boolean
}

/** Card/list summary for daybook and list views. */
export type DirectEntryToShedSummary = {
  id: string
  organizationId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  entryDate: string
  displayDate: string
  remarks: string | null
  status: GatePassStatus
  farmerAccountId: string
  farmerName: string
  accountNumber: string
  farmerPhone: string | null
  farmerAddress: string
  commodityId: string
  commodityLabel: string
  varietyId: string
  varietyLabel: string
  shedOptionId: string
  shedOptionLabel: string
  createdByName: string
  totalBags: number
  totalWeight: number | null
  labourAmount: number
  labourRecoveredAmount: number
  voidedAt: string | null
  voidedReason: string | null
  lots: DirectEntryToShedLotDetails[]
  /** Present on receiving gate pass daybook rows. */
  isGradedRestock?: boolean
}

/** Full details including charge lines. */
export type DirectEntryToShedDetails = DirectEntryToShedSummary & {
  chargeLines: DirectEntryToShedChargeLineDetails[]
}

export type NextDirectEntryToShedNumber = {
  gatePassNumber: number
}

export type CreateDirectEntryToShedLotInput = {
  commoditySizeId: string
  quantity: number
  /** Kg per bag; required when weight tracking is enabled. */
  weightPerBag?: number | null
}

/** POST body for `/direct-entry-to-shed` (without `organizationId`, added by the API client). */
export type CreateDirectEntryToShedInput = {
  farmerAccountId: string
  commodityId: string
  varietyId: string
  shedOptionId: string
  entryDate: string
  manualParchiNumber?: string | null
  remarks?: string | null
  lots: CreateDirectEntryToShedLotInput[]
  charges?: { chargeId: string; labourThekedarLedgerId: string }[]
  recoverChargeIds?: string[]
}

/** PATCH body — same shape as create; farmer must match the existing pass. */
export type UpdateDirectEntryToShedInput = CreateDirectEntryToShedInput

export type VoidDirectEntryToShedInput = {
  reason?: string
}

export type DirectEntryToShedEditChange = {
  path: string
  from: unknown
  to: unknown
}

export type DirectEntryToShedEditLogEntry = {
  id: string
  organizationId: string
  directEntryToShedId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  entryDate: string
  farmerName: string
  actorUserId: string
  actorName: string
  ipAddress: string | null
  userAgent: string | null
  changes: DirectEntryToShedEditChange[]
  createdAt: string
}

export type DirectEntryToShedEditLogPage = {
  items: DirectEntryToShedEditLogEntry[]
  nextCursor: string | null
}

export type ListDirectEntryToShedEditLogsParams = {
  directEntryToShedId?: string
  limit?: number
}

// --- Shed Grading ---

export type ShedGradingSourceKind =
  | 'storage_to_shed'
  | 'direct_entry_to_shed'
  | 'receiving_gate_pass'

export type ShedGradingInputDetails = {
  id: string
  sourceKind: ShedGradingSourceKind
  sourcePassId: string
  sourcePassNumber: number
  sourceLotId: string
  commoditySizeId: string
  sizeLabel: string
  quantityTaken: number
  weightTaken: number | null
  sourceBalanceAfter: number
}

export type ShedGradingOutputDetails = {
  id: string
  commoditySizeId: string
  sizeLabel: string
  varietyId: string | null
  varietyLabel: string | null
  quantity: number
  weight: number | null
  resultStorageToShedLotId: string | null
  resultDirectEntryToShedLotId: string | null
}

export type ShedGradingWastageLineDetails = {
  id: string
  commoditySizeId: string | null
  sizeLabel: string | null
  quantity: number
  weight: number | null
}

export type ShedGradingChargeLineDetails = {
  id: string
  chargeId: string
  activity: string
  rate: number
  rateUnit: ChargeRateUnit
  quantity: number
  amount: number
  labourThekedarLedgerId: string
  thekedarName: string
  journalVoucherId: string
  recoveryJournalVoucherId: string | null
  recoveredFromFarmer: boolean
}

/** Card/list summary for daybook and list views. */
export type ShedGradingSummary = {
  id: string
  organizationId: string
  gradingNumber: number
  manualParchiNumber: string | null
  entryDate: string
  displayDate: string
  remarks: string | null
  status: GatePassStatus
  farmerAccountId: string
  farmerName: string
  accountNumber: string
  farmerPhone: string | null
  farmerAddress: string
  commodityId: string
  commodityLabel: string
  varietyId: string
  varietyLabel: string
  shedOptionId: string
  shedOptionLabel: string
  createdByName: string
  totalInputQuantity: number
  totalOutputQuantity: number
  totalWastageQuantity: number
  totalInputWeight: number | null
  totalOutputWeight: number | null
  totalWastageWeight: number | null
  labourAmount: number
  labourRecoveredAmount: number
  resultDirectEntryToShedId: string | null
  voidedAt: string | null
  voidedReason: string | null
  inputs: ShedGradingInputDetails[]
  outputs: ShedGradingOutputDetails[]
  wastageLines: ShedGradingWastageLineDetails[]
}

/** Full details including charge lines. */
export type ShedGradingDetails = ShedGradingSummary & {
  chargeLines: ShedGradingChargeLineDetails[]
}

export type NextShedGradingNumber = {
  gradingNumber: number
}

export type CreateShedGradingOutputInput = {
  commoditySizeId: string
  quantity: number
  /** Total kg for this output line; required when weight tracking is enabled. */
  weight?: number | null
}

/** POST body for `/shed-grading` (without `organizationId`, added by the API client). */
export type CreateShedGradingInput = {
  farmerAccountId: string
  commodityId: string
  /** Optional — backend derives from selected source passes when omitted. */
  shedOptionId?: string
  varietyId: string
  entryDate: string
  manualParchiNumber?: string | null
  remarks?: string | null
  sourceStorageToShedIds: string[]
  sourceDirectEntryToShedIds: string[]
  outputs: CreateShedGradingOutputInput[]
  /** Rotten / damaged bags discarded during grading. Defaults to 0 when omitted. */
  wastageQuantity?: number
  charges?: { chargeId: string; labourThekedarLedgerId: string }[]
  recoverChargeIds?: string[]
}

export type VoidShedGradingInput = {
  reason?: string
}

// --- Shed Dispatch ---

export type ShedDispatchKind = 'farmer' | 'owner'
export type ShedDispatchSourceType =
  | 'storage_to_shed'
  | 'direct_entry_to_shed'
  | 'receiving_gate_pass'

export type ShedDispatchLineDetails = {
  id: string
  sourceType: ShedDispatchSourceType
  sourceLotId: string
  sourcePassId: string
  sourcePassNumber: number
  commodityId: string
  commodityLabel: string
  commoditySizeId: string
  sizeLabel: string
  varietyId: string
  varietyName: string
  quantityIssued: number
  weightIssued: number | null
  sourceBalanceAfter: number
  lotNumber: string | null
}

export type ShedDispatchSummary = {
  id: string
  organizationId: string
  dispatchKind: ShedDispatchKind
  dispatchNumber: number
  manualGatePassNo: string | null
  entryDate: string
  displayDate: string
  fromLocation: string
  toLocation: string
  truckNumber: string
  transportCompany: string | null
  lsNo: string | null
  driverName: string | null
  driverMobile: string | null
  netWeight: number | null
  remarks: string | null
  status: GatePassStatus
  farmerAccountId: string | null
  farmerName: string | null
  accountNumber: string | null
  createdByName: string
  totalBags: number
  totalWeight: number | null
  voidedAt: string | null
  voidedReason: string | null
  lines: ShedDispatchLineDetails[]
}

export type ShedDispatchDetails = ShedDispatchSummary

export type NextShedDispatchNumber = {
  dispatchNumber: number
}

export type ShedDispatchEligibleLot = {
  sourceType: ShedDispatchSourceType
  sourceLotId: string
  passId: string
  passNumber: number
  entryDate: string
  commodityId: string
  commodityLabel: string
  varietyId: string
  varietyLabel: string
  commoditySizeId: string
  sizeLabel: string
  remaining: number
  lotNumber: string | null
  farmerAccountId: string | null
  farmerName: string | null
  stockFilterLabel: string | null
}

export type ShedDispatchAllocationProposal = {
  sourceType: ShedDispatchSourceType
  sourceLotId: string
  passId: string
  passNumber: number
  entryDate: string
  commodityId: string
  commodityLabel: string
  varietyId: string
  varietyLabel: string
  commoditySizeId: string
  sizeLabel: string
  quantity: number
  remainingBefore: number
  lotNumber: string | null
}

export type ProposeShedDispatchAllocationsResult = {
  allocations: ShedDispatchAllocationProposal[]
  shortfalls: Array<{
    varietyId: string
    commoditySizeId: string
    requested: number
    allocated: number
    shortfall: number
  }>
}

export type CreateShedDispatchAllocationInput = {
  sourceType: ShedDispatchSourceType
  sourceLotId: string
  quantityIssued: number
}

export type CreateShedDispatchInput = {
  dispatchKind: ShedDispatchKind
  farmerAccountId?: string
  entryDate: string
  manualGatePassNo?: string | null
  fromLocation: string
  toLocation: string
  truckNumber: string
  transportCompany?: string | null
  lsNo?: string | null
  driverName?: string | null
  driverMobile?: string | null
  netWeight?: number | null
  remarks?: string | null
  allocations: CreateShedDispatchAllocationInput[]
}

export type VoidShedDispatchInput = {
  reason?: string
}

export type ListEligibleShedDispatchLotsParams = {
  dispatchKind: ShedDispatchKind
  farmerAccountId?: string
  varietyId?: string
  commoditySizeId?: string
}

export type ProposeShedDispatchAllocationsInput = {
  dispatchKind: ShedDispatchKind
  farmerAccountId?: string
  lines: Array<{
    varietyId: string
    commoditySizeId: string
    quantity: number
  }>
}
