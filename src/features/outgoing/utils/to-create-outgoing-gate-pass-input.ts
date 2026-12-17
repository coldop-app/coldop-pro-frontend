import { toEntryDate } from '@/features/incoming/utils/to-create-incoming-gate-pass-input'
import type {
  CreateOutgoingGatePassInput,
  OutgoingFormValues,
  OutgoingUiIncomingPass,
} from '@/features/outgoing/types'
import { getSelectedOutgoingAllocations } from '@/features/outgoing/utils/map-incoming-to-outgoing-passes'

function optionalText(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export type ToCreateOutgoingGatePassInputOptions = {
  stockFilterEnabled: boolean
  labourThekedarLedgerId?: string | null
  chargeIds?: string[]
  /** Subset of `chargeIds` recovered from the farmer. */
  recoverChargeIds?: string[]
  /** Visible incoming passes used to resolve allocation keys → source lot ids. */
  passes: OutgoingUiIncomingPass[]
}

/** Map validated wizard values (+ charge selection) to the POST body. */
export function toCreateOutgoingGatePassInput(
  values: OutgoingFormValues,
  options: ToCreateOutgoingGatePassInputOptions,
): CreateOutgoingGatePassInput {
  const allocations = getSelectedOutgoingAllocations(values, options.passes)
  if (allocations.length === 0) {
    throw new Error('Select at least one lot with bags to send out.')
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

  const input: CreateOutgoingGatePassInput = {
    farmerAccountId: values.farmerAccountId,
    commodityId: values.commodityId,
    entryDate: toEntryDate(values.date),
    fromLocation: values.fromLocation.trim(),
    toLocation: values.toLocation.trim(),
    lots,
  }

  if (options.stockFilterEnabled) {
    const stockFilterOptionId = optionalText(values.stockFilterOptionId)
    if (stockFilterOptionId) input.stockFilterOptionId = stockFilterOptionId
  }

  const manualParchiNumber = optionalText(values.manualParchiNumber)
  if (manualParchiNumber) input.manualParchiNumber = manualParchiNumber

  const truckNumber = optionalText(values.truckNumber)
  if (truckNumber) input.truckNumber = truckNumber

  const remarks = optionalText(values.remarks)
  if (remarks) input.remarks = remarks

  const chargeIds = [...new Set(options.chargeIds ?? [])]
  if (chargeIds.length > 0) {
    input.charges = chargeIds.map((chargeId) => ({ chargeId }))

    const thekedarId = optionalText(options.labourThekedarLedgerId)
    if (thekedarId) input.labourThekedarLedgerId = thekedarId

    const chargeIdSet = new Set(chargeIds)
    const recoverChargeIds = [...new Set(options.recoverChargeIds ?? [])].filter((id) =>
      chargeIdSet.has(id),
    )
    // Omit when empty: the store bears every labour charge.
    if (recoverChargeIds.length > 0) input.recoverChargeIds = recoverChargeIds
  }

  return input
}
