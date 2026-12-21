import { BAG_SIZES } from '@/lib/constants'
import type { ShedGradingSourceKind } from '@/features/shed/types'

export type ShedGradingSelectedSource = {
  kind: Exclude<ShedGradingSourceKind, 'receiving_gate_pass'>
  id: string
}

export type ShedGradingQuantityRow = {
  size: string
  isExtra: boolean
  qty: number | undefined
}

export type ShedGradingFormValues = {
  farmerAccountId: string
  commodityId: string
  varietyId: string
  selectedSources: ShedGradingSelectedSource[]
  manualParchiNumber: string
  date: string
  quantities: ShedGradingQuantityRow[]
  /** Rotten / damaged bags discarded during grading. Independent of graded output. */
  wastageQuantity: number | undefined
  remarks: string
}

/** Graded bags are packed to a standard 50 kg. */
export const GRADING_KG_PER_BAG = 50

export function createDefaultGradingQuantities(
  bagSizes: readonly string[] = BAG_SIZES,
): ShedGradingQuantityRow[] {
  return bagSizes.map((size) => ({
    size,
    isExtra: false,
    qty: undefined,
  }))
}

export function createEmptyGradingQuantityRow(): ShedGradingQuantityRow {
  return {
    size: '',
    isExtra: true,
    qty: undefined,
  }
}

export function createInitialShedGradingValues(
  bagSizes?: readonly string[],
  dateIso = new Date().toISOString(),
): ShedGradingFormValues {
  return {
    farmerAccountId: '',
    commodityId: '',
    varietyId: '',
    selectedSources: [],
    manualParchiNumber: '',
    date: dateIso,
    quantities: createDefaultGradingQuantities(bagSizes),
    wastageQuantity: undefined,
    remarks: '',
  }
}

export function gradingRowWeightKg(row: ShedGradingQuantityRow) {
  return (row.qty ?? 0) * GRADING_KG_PER_BAG
}

export function gradingTotalWeightKg(rows: readonly ShedGradingQuantityRow[]) {
  return rows.reduce((sum, row) => sum + gradingRowWeightKg(row), 0)
}

export function getActiveGradingQuantityRows(quantities: ShedGradingQuantityRow[]) {
  return quantities.filter((row) => (row.qty ?? 0) > 0)
}

export function sumGradingBags(quantities: ShedGradingQuantityRow[]) {
  return quantities.reduce((sum, row) => sum + (row.qty ?? 0), 0)
}

export function sourceKey(source: ShedGradingSelectedSource) {
  return `${source.kind}:${source.id}`
}
