import type { ShedDispatchEligibleLot } from '@/features/shed/types'

export type ShedDispatchStockSummarySize = {
  id: string
  label: string
}

export type ShedDispatchStockSummaryRow = {
  varietyId: string
  varietyLabel: string
  quantitiesBySizeId: Record<string, number>
  total: number
}

export type ShedDispatchStockSummary = {
  sizes: ShedDispatchStockSummarySize[]
  rows: ShedDispatchStockSummaryRow[]
  totalsBySizeId: Record<string, number>
  grandTotal: number
}

/** Remaining shed bags pivoted by variety and size for the dispatch details step. */
export function buildShedDispatchStockSummary(
  lots: readonly ShedDispatchEligibleLot[],
  sizes: ReadonlyArray<{ id: string; name: string }>,
): ShedDispatchStockSummary {
  const sizeColumns: ShedDispatchStockSummarySize[] = sizes.map((size) => ({
    id: size.id,
    label: size.name.trim() || size.id,
  }))
  const sizeIds = new Set(sizeColumns.map((size) => size.id))

  for (const lot of lots) {
    if (!lot.commoditySizeId || sizeIds.has(lot.commoditySizeId)) continue
    sizeColumns.push({
      id: lot.commoditySizeId,
      label: lot.sizeLabel.trim() || lot.commoditySizeId,
    })
    sizeIds.add(lot.commoditySizeId)
  }

  const byVariety = new Map<
    string,
    { varietyLabel: string; quantitiesBySizeId: Record<string, number> }
  >()

  for (const lot of lots) {
    if (lot.remaining <= 0 || !lot.varietyId) continue
    const existing = byVariety.get(lot.varietyId) ?? {
      varietyLabel: lot.varietyLabel.trim() || lot.varietyId,
      quantitiesBySizeId: {},
    }
    existing.quantitiesBySizeId[lot.commoditySizeId] =
      (existing.quantitiesBySizeId[lot.commoditySizeId] ?? 0) + lot.remaining
    byVariety.set(lot.varietyId, existing)
  }

  const rows: ShedDispatchStockSummaryRow[] = [...byVariety.entries()]
    .map(([varietyId, row]) => {
      let total = 0
      for (const size of sizeColumns) {
        total += row.quantitiesBySizeId[size.id] ?? 0
      }
      return {
        varietyId,
        varietyLabel: row.varietyLabel,
        quantitiesBySizeId: row.quantitiesBySizeId,
        total,
      }
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => a.varietyLabel.localeCompare(b.varietyLabel))

  const totalsBySizeId: Record<string, number> = {}
  let grandTotal = 0
  for (const size of sizeColumns) {
    const sizeTotal = rows.reduce(
      (sum, row) => sum + (row.quantitiesBySizeId[size.id] ?? 0),
      0,
    )
    totalsBySizeId[size.id] = sizeTotal
    grandTotal += sizeTotal
  }

  return { sizes: sizeColumns, rows, totalsBySizeId, grandTotal }
}
