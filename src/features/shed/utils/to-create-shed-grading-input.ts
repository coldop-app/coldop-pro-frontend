import type { LabourChargeInput } from '@/features/incoming/wizard/charges-form'
import {
  GRADING_KG_PER_BAG,
  type ShedGradingFormValues,
} from '@/features/shed/schemas/shed-grading-form-types'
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
  labourCharges?: LabourChargeInput[]
  recoverChargeIds?: string[]
  /** When true, include total `weight` (qty × 50 kg) on each output line. */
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
      const weight = Number((quantity * GRADING_KG_PER_BAG).toFixed(3))
      return {
        commoditySizeId: row.size,
        quantity,
        ...(options?.enableWeightTracking ? { weight } : {}),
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

  const labourCharges = options?.labourCharges ?? []
  if (labourCharges.length > 0) {
    input.charges = labourCharges
    const chargeIdSet = new Set(labourCharges.map((line) => line.chargeId))
    const recoverChargeIds = (options?.recoverChargeIds ?? []).filter((id) => chargeIdSet.has(id))
    if (recoverChargeIds.length > 0) input.recoverChargeIds = recoverChargeIds
  }

  return input
}
