import type * as z from 'zod'

import { incomingFormSchema } from '@/features/incoming/schemas/incoming-form-schema'

/** Gate-pass step values (UI shape; mapped to the API body by `toCreateIncomingGatePassInput`). */
export type IncomingFormValues = z.infer<typeof incomingFormSchema>

export type GatePassStatus = 'posted' | 'voided'
export type ChargeRateUnit = 'bag' | 'kg' | 'flat'
export type BillingRateUnit = 'bag' | 'quintal' | 'kg'

/** One lot (bag size / location slice) on a gate pass. */
export type IncomingGatePassLotDetails = {
  id: string
  commoditySizeId: string
  sizeLabel: string
  chamberId: string | null
  floorId: string | null
  row: string | null
  locationLabel: string
  initialQuantity: number
  currentQuantity: number
  initialWeight: number | null
  currentWeight: number | null
  lotNumber: string | null
}

export type IncomingGatePassChargeLineDetails = {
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

export type IncomingGatePassRentSummary = {
  billId: string
  billNumber: number
  financialYearId: string
  billingTermId: string | null
  status: 'issued' | 'cancelled'
  rate: number
  rateUnit: BillingRateUnit
  quantity: number
  amount: number
  journalVoucherId: string
}

/** Gate-pass row from the list endpoint. */
export type IncomingGatePassSummary = {
  id: string
  organizationId: string
  gatePassNumber: number
  manualParchiNumber: string | null
  /** `YYYY-MM-DD` entry date. */
  entryDate: string
  /** Asia/Kolkata en-IN datetime derived from `createdAt`. */
  displayDate: string
  truckNumber: string | null
  remarks: string | null
  status: GatePassStatus
  farmerAccountId: string
  farmerName: string
  accountNumber: string
  farmerPhone: string | null
  farmerAddress: string
  commodityId: string
  commodityLabel: string
  varietyId: string | null
  varietyLabel: string | null
  stockFilterOptionId: string | null
  stockFilterLabel: string | null
  createdByName: string
  totalBags: number
  totalWeight: number | null
  rentAmount: number
  labourAmount: number
  labourRecoveredAmount: number
  /** ISO timestamp over JSON. */
  voidedAt: string | null
  voidedReason: string | null
  /** True when this pass was created by a farmer-to-farmer stock transfer. */
  isStockTransfer: boolean
  lots: IncomingGatePassLotDetails[]
}

/** Full gate pass: summary plus charge lines and the on-inward rent bill. */
export type IncomingGatePassDetails = IncomingGatePassSummary & {
  chargeLines: IncomingGatePassChargeLineDetails[]
  rentSummary: IncomingGatePassRentSummary | null
}

export type IncomingGatePassPage = {
  items: IncomingGatePassSummary[]
  nextCursor: string | null
}

export type NextIncomingGatePassNumber = {
  gatePassNumber: number
}

export type ThekedarLedgerDetails = {
  id: string
  name: string
}

export type CreateIncomingGatePassLotInput = {
  commoditySizeId: string
  initialQuantity: number
  initialWeight?: number | null
  chamberId?: string | null
  floorId?: string | null
  row?: string | null
  lotNumber?: string | null
}

/** POST body for `/incoming-gate-passes` (without `organizationId`, added by the API client). */
export type CreateIncomingGatePassInput = {
  farmerAccountId: string
  commodityId: string
  varietyId?: string | null
  stockFilterOptionId?: string | null
  /** `YYYY-MM-DD` */
  entryDate: string
  manualParchiNumber?: string | null
  truckNumber?: string | null
  remarks?: string | null
  lots: CreateIncomingGatePassLotInput[]
  labourThekedarLedgerId?: string | null
  charges?: { chargeId: string }[]
  /**
   * Subset of `charges[].chargeId` to recover from the farmer.
   * Omitted ids are store-borne. Default on-inward rent is applied server-side.
   */
  recoverChargeIds?: string[]
}

export type UpdateIncomingGatePassLotInput = CreateIncomingGatePassLotInput & {
  /** Existing lot id — omit for newly added lots. */
  id?: string
}

/** PATCH body for `/incoming-gate-passes/:id` (without `organizationId`). */
export type UpdateIncomingGatePassInput = Omit<CreateIncomingGatePassInput, 'lots'> & {
  lots: UpdateIncomingGatePassLotInput[]
}

export type VoidIncomingGatePassInput = {
  reason?: string
}

export type ListIncomingGatePassesParams = {
  q?: string
  farmerAccountId?: string
  status?: GatePassStatus
  limit?: number
}

export type IncomingGatePassEditChange = {
  path: string
  from: unknown
  to: unknown
}

export type IncomingGatePassEditLogEntry = {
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
  changes: IncomingGatePassEditChange[]
  createdAt: string
}

export type IncomingGatePassEditLogPage = {
  items: IncomingGatePassEditLogEntry[]
  nextCursor: string | null
}

export type ListIncomingGatePassEditLogsParams = {
  gatePassId?: string
  limit?: number
}
