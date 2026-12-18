import type { ShedGradingFormValues } from '@/features/shed/schemas/shed-grading-form-types'
import type { CreateShedGradingInput } from '@/features/shed/types'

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

export type ToCreateShedGradingInputOptions = {
  labourThekedarLedgerId?: string | null
  chargeIds?: string[]
  recoverChargeIds?: string[]
  /** When true, include total `weight` (qty × kg/bag) on each output line. */
  enableWeightTracking?: boolean
}

/** Map shed grading form values to POST /shed-grading body. */
export function toCreateShedGradingInput(
  values: ShedGradingFormValues,
  options?: ToCreateShedGradingInputOptions,
): CreateShedGradingInput {
  const outputs = values.quantities
    .filter((row) => (row.qty ?? 0) > 0 && row.size.trim() !== '')
    .map((row) => {
      const quantity = row.qty as number
      // Form stores kg/bag; API expects total kg for the line.
      const weight =
        row.weight == null ? null : Number((quantity * row.weight).toFixed(3))
      return {
        commoditySizeId: row.size,
        quantity,
        ...(options?.enableWeightTracking || weight != null ? { weight } : {}),
      }
    })

  const input: CreateShedGradingInput = {
    farmerAccountId: values.farmerAccountId,
    commodityId: values.commodityId,
    varietyId: values.varietyId,
    entryDate: toEntryDate(values.date),
    sourceStorageToShedIds: values.selectedSources
      .filter((source) => source.kind === 'storage_to_shed')
      .map((source) => source.id),
    sourceDirectEntryToShedIds: values.selectedSources
      .filter((source) => source.kind === 'direct_entry_to_shed')
      .map((source) => source.id),
    outputs,
    wastageQuantity: values.wastageQuantity ?? 0,
  }

  const manualParchiNumber = optionalText(values.manualParchiNumber)
  if (manualParchiNumber) input.manualParchiNumber = manualParchiNumber

  const remarks = optionalText(values.remarks)
  if (remarks) input.remarks = remarks

  const chargeIds = options?.chargeIds ?? []
  if (chargeIds.length > 0) {
    input.labourThekedarLedgerId = options?.labourThekedarLedgerId ?? null
    input.charges = chargeIds.map((chargeId) => ({ chargeId }))
    const recoverChargeIds = options?.recoverChargeIds ?? []
    if (recoverChargeIds.length > 0) input.recoverChargeIds = recoverChargeIds
  }

  return input
}
