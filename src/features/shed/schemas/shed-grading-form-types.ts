import { BAG_SIZES, BAG_TYPES, DEFAULT_BAG_TYPE } from '@/lib/constants'
import type { ShedGradingSourceKind } from '@/features/shed/types'

export type ShedGradingSelectedSource = {
  kind: ShedGradingSourceKind
  id: string
}

export type ShedGradingQuantityRow = {
  size: string
  isExtra: boolean
  qty: number | undefined
  bagType: (typeof BAG_TYPES)[number]
  /** Kg per bag (form); converted to total kg on submit. */
  weight: number | undefined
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

export const JUTE_BAG_WEIGHT = 0.7
export const LENO_BAG_WEIGHT = 0.06

export function createDefaultGradingQuantities(
  bagSizes: readonly string[] = BAG_SIZES,
): ShedGradingQuantityRow[] {
  return bagSizes.map((size) => ({
    size,
    isExtra: false,
    qty: undefined,
    bagType: DEFAULT_BAG_TYPE,
    weight: undefined,
  }))
}

export function createEmptyGradingQuantityRow(): ShedGradingQuantityRow {
  return {
    size: '',
    isExtra: true,
    qty: undefined,
    bagType: DEFAULT_BAG_TYPE,
    weight: undefined,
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

export function getBagWeightKg(bagType: string) {
  return bagType === 'LENO' ? LENO_BAG_WEIGHT : JUTE_BAG_WEIGHT
}

export function gradingTotalWeightKg(rows: readonly ShedGradingQuantityRow[]) {
  return rows.reduce((sum, row) => sum + (row.qty ?? 0) * (row.weight ?? 0), 0)
}

export function gradingRowBagWeightKg(row: ShedGradingQuantityRow) {
  return (row.qty ?? 0) * getBagWeightKg(row.bagType)
}

export function gradingRowNetProductKg(row: ShedGradingQuantityRow) {
  return (row.qty ?? 0) * (row.weight ?? 0) - gradingRowBagWeightKg(row)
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
