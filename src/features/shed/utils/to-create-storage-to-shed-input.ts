import type { LabourChargeInput } from '@/features/incoming/wizard/charges-form'
import type { CreateStorageToShedInput, ShedFormValues, ShedUiIncomingPass } from '@/features/shed/types'
import { getSelectedShedAllocations } from '@/features/shed/utils/map-incoming-to-shed-passes'

function toEntryDate(isoDatetime: string): string {
  const date = new Date(isoDatetime)
  if (Number.isNaN(date.getTime())) {
    return isoDatetime.slice(0, 10)
  }
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function optionalText(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export type ToCreateStorageToShedInputOptions = {
  visiblePasses: ShedUiIncomingPass[]
  labourCharges?: LabourChargeInput[]
  recoverChargeIds?: string[]
}

/** Map validated shed wizard values to POST /storage-to-shed body. */
export function toCreateStorageToShedInput(
  values: ShedFormValues,
  options: ToCreateStorageToShedInputOptions,
): CreateStorageToShedInput {
  const selected = getSelectedShedAllocations(values, options.visiblePasses)
  const linesBySource = new Map<string, number>()
  for (const item of selected) {
    const prev = linesBySource.get(item.lot.id) ?? 0
    linesBySource.set(item.lot.id, prev + item.quantity)
  }

  const input: CreateStorageToShedInput = {
    farmerAccountId: values.farmerAccountId,
    commodityId: values.commodityId,
    shedOptionId: values.shedOptionId,
    entryDate: toEntryDate(values.date),
    lots: [...linesBySource.entries()].map(([sourceIncomingGatePassLotId, quantity]) => ({
      sourceIncomingGatePassLotId,
      quantity,
    })),
  }

  const stockFilterOptionId = optionalText(values.stockFilterOptionId)
  if (stockFilterOptionId) input.stockFilterOptionId = stockFilterOptionId

  const manualParchiNumber = optionalText(values.manualParchiNumber)
  if (manualParchiNumber) input.manualParchiNumber = manualParchiNumber

  const remarks = optionalText(values.remarks)
  if (remarks) input.remarks = remarks

  const labourCharges = options.labourCharges ?? []
  if (labourCharges.length > 0) {
    input.charges = labourCharges
    const chargeIdSet = new Set(labourCharges.map((line) => line.chargeId))
    const recover = (options.recoverChargeIds ?? []).filter((id) => chargeIdSet.has(id))
    if (recover.length > 0) input.recoverChargeIds = recover
  }

  return input
}
