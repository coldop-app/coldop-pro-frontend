import type { DirectShedFormValues } from '@/features/shed/schemas/direct-shed-form-schema'
import type { CreateDirectEntryToShedInput } from '@/features/shed/types'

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

export type ToCreateDirectEntryToShedInputOptions = {
  labourThekedarLedgerId?: string | null
  chargeIds?: string[]
  recoverChargeIds?: string[]
  /** When true, include `weightPerBag` from form `weight` (kg per bag). */
  enableWeightTracking?: boolean
}

/** Map validated direct-shed wizard values to POST /direct-entry-to-shed body. */
export function toCreateDirectEntryToShedInput(
  values: DirectShedFormValues,
  options: ToCreateDirectEntryToShedInputOptions = {},
): CreateDirectEntryToShedInput {
  const lotsBySize = new Map<string, { quantity: number; weightPerBag?: number }>()

  for (const row of values.quantities) {
    const qty = row.qty ?? 0
    const sizeId = row.size.trim()
    if (qty <= 0 || sizeId === '') continue

    const prev = lotsBySize.get(sizeId)
    const nextQty = (prev?.quantity ?? 0) + qty
    const lot: { quantity: number; weightPerBag?: number } = { quantity: nextQty }

    if (options.enableWeightTracking && row.weight != null) {
      // Same size should not appear twice with different weights in a valid form;
      // keep the last entered per-bag weight when merging.
      lot.weightPerBag = row.weight
    }

    lotsBySize.set(sizeId, lot)
  }

  const input: CreateDirectEntryToShedInput = {
    farmerAccountId: values.farmerAccountId,
    commodityId: values.commodityId,
    varietyId: values.varietyId,
    shedOptionId: values.shedOptionId,
    entryDate: toEntryDate(values.date),
    lots: [...lotsBySize.entries()].map(([commoditySizeId, lot]) => ({
      commoditySizeId,
      quantity: lot.quantity,
      ...(lot.weightPerBag != null ? { weightPerBag: lot.weightPerBag } : {}),
    })),
  }

  const manualParchiNumber = optionalText(values.manualParchiNumber)
  if (manualParchiNumber) input.manualParchiNumber = manualParchiNumber

  const remarks = optionalText(values.remarks)
  if (remarks) input.remarks = remarks

  const chargeIds = options.chargeIds ?? []
  if (chargeIds.length > 0) {
    input.charges = chargeIds.map((chargeId) => ({ chargeId }))
    input.labourThekedarLedgerId = options.labourThekedarLedgerId ?? null
    const recover = (options.recoverChargeIds ?? []).filter((id) => chargeIds.includes(id))
    if (recover.length > 0) input.recoverChargeIds = recover
  }

  return input
}
