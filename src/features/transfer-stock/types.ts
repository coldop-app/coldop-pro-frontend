import type * as z from 'zod'
import type { OutgoingUiIncomingPass, OutgoingUiLot } from '@/features/outgoing/types'
import { transferFormSchema } from '@/features/transfer-stock/schemas/transfer-form-schema'

export type TransferFormValues = z.infer<typeof transferFormSchema>

export type TransferUiIncomingPass = OutgoingUiIncomingPass
export type TransferUiLot = OutgoingUiLot

export type CreateStockTransferLotInput = {
  sourceIncomingGatePassLotId: string
  quantity: number
}

export type CreateStockTransferInput = {
  fromFarmerAccountId: string
  toFarmerAccountId: string
  commodityId: string
  stockFilterOptionId?: string
  entryDate: string
  remarks?: string
  lots: CreateStockTransferLotInput[]
}

export type StockTransferLotDetails = {
  id: string
  sourceIncomingGatePassLotId: string
  destinationIncomingGatePassLotId: string | null
  commoditySizeId: string
  sizeLabel: string
  quantity: number
  weight: number | null
  lotNumber: string | null
  locationLabel: string
  sourceGatePassNumber: number
}

export type StockTransferSummary = {
  id: string
  organizationId: string
  transferNumber: number
  entryDate: string
  displayDate: string
  remarks: string | null
  fromFarmerAccountId: string
  fromFarmerName: string
  fromAccountNumber: string
  fromAddress: string
  fromPhone: string | null
  toFarmerAccountId: string
  toFarmerName: string
  toAccountNumber: string
  toAddress: string
  toPhone: string | null
  commodityId: string
  commodityLabel: string
  varietyLabel: string | null
  stockFilterOptionId: string | null
  stockFilterLabel: string | null
  totalBags: number
  totalWeight: number | null
  truckNumber: string | null
  outgoingGatePassId: string
  outgoingGatePassNumber: number
  incomingGatePassId: string
  incomingGatePassNumber: number
  createdByName: string
  lots: StockTransferLotDetails[]
}

export type StockTransferDetails = StockTransferSummary

export type StockTransferPage = {
  items: StockTransferSummary[]
  nextCursor: string | null
}
