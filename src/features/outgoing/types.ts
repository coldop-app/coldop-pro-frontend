import type * as z from 'zod'

import type { ChargeRateUnit, GatePassStatus } from '@/features/incoming/types'
import { outgoingFormSchema } from '@/features/outgoing/schemas/outgoing-form-schema'

export type OutgoingFormValues = z.infer<typeof outgoingFormSchema>

export type OutgoingUiLot = {
  id: string
  sizeId: string
  sizeLabel: string
  /** Bags still available on this lot. */
  currentQuantity: number
  /** Original bags when the lot was created (for matrix color coding). */
  initialQuantity: number
  /** Kg still available on this lot. Null when weight tracking is off. */
  currentWeight: number | null
  chamberId: string | null
  floorId: string | null
  row: string | null
  locationLabel: string
}

export type OutgoingUiIncomingPass = {
  id: string
  gatePassNo: number
  date: string
  varietyLabel: string
  stockFilterOptionId: string | null
  stockFilterLabel: string | null
  manualParchiNumber: string | null
  lots: OutgoingUiLot[]
}

export type OutgoingUiAllocation = {
  key: string
  pass: OutgoingUiIncomingPass
  lot: OutgoingUiLot
  quantity: number
}

export type OutgoingGatePassLotDetails = {
  id: string
  sourceIncomingGatePassLotId: string
  sourceIncomingGatePassId: string
  sourceGatePassNumber: number
  commoditySizeId: string
  sizeLabel: string
  varietyId: string | null
  varietyLabel: string | null
  quantity: number
  weight: number | null
  sourceBalanceAfter: number | null
  lotNumber: string | null
  locationLabel: string
}

export type OutgoingGatePassChargeLineDetails = {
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

/** Gate-pass row from the create response. */
export type OutgoingGatePassSummary = {
  id: string
  organizationId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  /** `YYYY-MM-DD` entry date. */
  entryDate: string
  /** Asia/Kolkata en-IN datetime derived from `createdAt`. */
  displayDate: string
  truckNumber: string | null
  fromLocation: string
  toLocation: string
  remarks: string | null
  status: GatePassStatus
  farmerAccountId: string
  farmerName: string
  accountNumber: string
  farmerPhone: string | null
  farmerAddress: string
  commodityId: string
  commodityLabel: string
  stockFilterOptionId: string | null
  stockFilterLabel: string | null
  createdByName: string
  totalBags: number
  totalWeight: number | null
  labourAmount: number
  labourRecoveredAmount: number
  /** ISO timestamp over JSON. */
  voidedAt: string | null
  voidedReason: string | null
  /** True when this pass was created by a farmer-to-farmer stock transfer. */
  isStockTransfer: boolean
  lots: OutgoingGatePassLotDetails[]
}

/** Full gate pass: summary plus charge lines. */
export type OutgoingGatePassDetails = OutgoingGatePassSummary & {
  chargeLines: OutgoingGatePassChargeLineDetails[]
}

export type CreateOutgoingGatePassLotInput = {
  sourceIncomingGatePassLotId: string
  quantity: number
}

/** POST body for `/outgoing-gate-passes` (without `organizationId`, added by the API client). */
export type CreateOutgoingGatePassInput = {
  farmerAccountId: string
  commodityId: string
  stockFilterOptionId?: string | null
  /** `YYYY-MM-DD` */
  entryDate: string
  manualParchiNumber?: string | null
  truckNumber?: string | null
  fromLocation: string
  toLocation: string
  remarks?: string | null
  lots: CreateOutgoingGatePassLotInput[]
  charges?: { chargeId: string; labourThekedarLedgerId: string }[]
  /**
   * Subset of `charges[].chargeId` to recover from the farmer.
   * Omitted ids are store-borne.
   */
  recoverChargeIds?: string[]
}

/** PATCH body — same shape as create; farmer must match the existing pass. */
export type UpdateOutgoingGatePassInput = CreateOutgoingGatePassInput

export type VoidOutgoingGatePassInput = {
  reason?: string
}

export type OutgoingGatePassEditChange = {
  path: string
  from: unknown
  to: unknown
}

export type OutgoingGatePassEditLogEntry = {
  id: string
  organizationId: string
  gatePassId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  entryDate: string
  farmerName: string
  actorUserId: string
  actorName: string
  ipAddress: string | null
  userAgent: string | null
  changes: OutgoingGatePassEditChange[]
  createdAt: string
}

export type OutgoingGatePassEditLogPage = {
  items: OutgoingGatePassEditLogEntry[]
  nextCursor: string | null
}

export type ListOutgoingGatePassEditLogsParams = {
  gatePassId?: string
  limit?: number
}
