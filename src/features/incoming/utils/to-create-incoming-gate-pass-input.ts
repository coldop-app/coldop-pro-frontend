import type { CreateIncomingGatePassInput, IncomingFormValues } from '@/features/incoming/types'

/**
 * Local `YYYY-MM-DD` for the picked date.
 * The date picker yields an ISO instant of local midnight, so UTC getters (or
 * `toISOString().slice(0, 10)`) would shift the day back for timezones ahead of UTC.
 */
export function toEntryDate(isoDatetime: string): string {
  const date = new Date(isoDatetime)
  if (Number.isNaN(date.getTime())) {
    return isoDatetime.slice(0, 10)
  }
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function optionalText(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

/** The API stores weights as numeric(12, 3). */
function toWeight(value: number | undefined): number | undefined {
  if (value == null || !Number.isFinite(value)) return undefined
  return Number(value.toFixed(3))
}

export type ToCreateIncomingGatePassInputOptions = {
  stockFilterEnabled: boolean
  enableWeightTracking: boolean
  labourThekedarLedgerId?: string | null
  chargeIds?: string[]
  /** Subset of `chargeIds` recovered from the farmer. */
  recoverChargeIds?: string[]
}

/** Map validated gate-pass step values (+ charge selection) to the POST body. */
export function toCreateIncomingGatePassInput(
  values: IncomingFormValues,
  options: ToCreateIncomingGatePassInputOptions,
): CreateIncomingGatePassInput {
  const lots = values.quantities
    .filter((row) => (row.qty ?? 0) > 0)
    .map((row) => {
      const lot: CreateIncomingGatePassInput['lots'][number] = {
        commoditySizeId: row.size,
        initialQuantity: row.qty ?? 0,
      }

      const chamberId = optionalText(row.chamber)
      const floorId = optionalText(row.floor)
      const rowLabel = optionalText(row.row)
      if (chamberId) lot.chamberId = chamberId
      if (floorId) lot.floorId = floorId
      if (rowLabel) lot.row = rowLabel

      if (options.enableWeightTracking) {
        const weight = toWeight(row.weight)
        if (weight !== undefined) lot.initialWeight = weight
      }

      const lotNumber = optionalText(row.lotNumber)
      if (lotNumber) lot.lotNumber = lotNumber

      return lot
    })

  const input: CreateIncomingGatePassInput = {
    farmerAccountId: values.farmerAccountId,
    commodityId: values.commodity,
    entryDate: toEntryDate(values.date),
    lots,
  }

  const varietyId = optionalText(values.variety)
  if (varietyId) input.varietyId = varietyId

  if (options.stockFilterEnabled) {
    const stockFilterOptionId = optionalText(values.stockFilter)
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
