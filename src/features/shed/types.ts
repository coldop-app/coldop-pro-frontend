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
  labourThekedarLedgerId?: string | null
  charges?: { chargeId: string }[]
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
