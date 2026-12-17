import type {
  CreateStockTransferInput,
  StockTransferDetails,
  StockTransferPage,
} from '@/features/transfer-stock/types'
import { api } from '@/lib/api/client'

const facilityBase = '/api/v1/owner/facility'
const stockTransfersPath = `${facilityBase}/stock-transfers`

export async function createStockTransfer(
  organizationId: string,
  input: CreateStockTransferInput,
): Promise<StockTransferDetails> {
  const { data } = await api.post<StockTransferDetails>(stockTransfersPath, {
    ...input,
    organizationId,
  })
  return data
}

export type ListStockTransfersParams = {
  q?: string
  fromFarmerAccountId?: string
  toFarmerAccountId?: string
  fromDate?: string
  toDate?: string
  limit?: number
  cursor?: string
}

export async function listStockTransfers(
  organizationId: string,
  params: ListStockTransfersParams = {},
): Promise<StockTransferPage> {
  const { data } = await api.get<StockTransferPage>(stockTransfersPath, {
    params: { organizationId, ...params },
  })
  return data
}
