import { toEntryDate } from '@/features/incoming/utils/to-create-incoming-gate-pass-input'
import type { OutgoingUiIncomingPass } from '@/features/outgoing/types'
import { getSelectedOutgoingAllocations } from '@/features/outgoing/utils/map-incoming-to-outgoing-passes'
import type {
  CreateStockTransferInput,
  TransferFormValues,
} from '@/features/transfer-stock/types'

function optionalText(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export type ToCreateStockTransferInputOptions = {
  stockFilterEnabled: boolean
  passes: OutgoingUiIncomingPass[]
}

/** Map validated wizard values to the POST body. */
export function toCreateStockTransferInput(
  values: TransferFormValues,
  options: ToCreateStockTransferInputOptions,
): CreateStockTransferInput {
  const allocations = getSelectedOutgoingAllocations(values, options.passes)
  if (allocations.length === 0) {
    throw new Error('Select at least one lot with bags to transfer.')
  }

  const bySourceLot = new Map<string, number>()
  for (const allocation of allocations) {
    bySourceLot.set(
      allocation.lot.id,
      (bySourceLot.get(allocation.lot.id) ?? 0) + allocation.quantity,
    )
  }

  const lots = [...bySourceLot.entries()].map(([sourceIncomingGatePassLotId, quantity]) => ({
    sourceIncomingGatePassLotId,
    quantity,
  }))

  const input: CreateStockTransferInput = {
    fromFarmerAccountId: values.fromFarmerAccountId,
    toFarmerAccountId: values.toFarmerAccountId,
    commodityId: values.commodityId,
    entryDate: toEntryDate(values.date),
    lots,
  }

  if (options.stockFilterEnabled) {
    const stockFilterOptionId = optionalText(values.stockFilterOptionId)
    if (stockFilterOptionId) input.stockFilterOptionId = stockFilterOptionId
  }

  const remarks = optionalText(values.remarks)
  if (remarks) input.remarks = remarks

  return input
}
