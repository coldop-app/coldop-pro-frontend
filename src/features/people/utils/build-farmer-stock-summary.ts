import type { DaybookItem } from '@/features/daybook/types'
import type {
  FarmerStockSummary,
  StockSummaryCell,
  StockSummaryLabel,
  StockSummaryTotals,
  StockSummaryVariety,
} from '@/features/people/types'
import type { Commodity } from '@/features/settings/types'

const UNSPECIFIED_VARIETY_LABEL = 'Unspecified'

type AggregateRow = {
  varietyId: string | null
  commoditySizeId: string
  stockFilterOptionId: string | null
  current: number
  initial: number
  outgoing: number
}

export type BuildFarmerStockSummaryInput = {
  entries: DaybookItem[]
  commodity: Commodity
  stockFilterEnabled: boolean
  stockFilters: StockSummaryLabel[]
}

function cellKey(row: AggregateRow): string {
  return `${row.varietyId ?? 'null'}\u001f${row.commoditySizeId}\u001f${row.stockFilterOptionId ?? 'null'}`
}

function sumStockTotals(cells: StockSummaryCell[]): StockSummaryTotals {
  let current = 0
  let initial = 0
  let outgoing = 0
  for (const cell of cells) {
    current += cell.current
    initial += cell.initial
    outgoing += cell.outgoing
  }
  return { current, initial, outgoing }
}

function buildStockVarieties(
  catalogVarieties: Commodity['varieties'],
  aggregateRows: AggregateRow[],
  varietyLabelsById: Map<string, string>,
): StockSummaryVariety[] {
  const stockVarietyIds = new Set<string>()
  let hasUnspecified = false
  for (const row of aggregateRows) {
    if (row.varietyId == null) {
      hasUnspecified = true
      continue
    }
    stockVarietyIds.add(row.varietyId)
  }

  const varieties: StockSummaryVariety[] = []
  const seen = new Set<string>()

  for (const variety of catalogVarieties) {
    if (!variety.active && !stockVarietyIds.has(variety.id)) continue
    varieties.push({
      id: variety.id,
      label: variety.name.trim() || variety.id,
    })
    seen.add(variety.id)
  }

  for (const row of aggregateRows) {
    if (row.varietyId == null || seen.has(row.varietyId)) continue
    varieties.push({
      id: row.varietyId,
      label: varietyLabelsById.get(row.varietyId) ?? row.varietyId,
    })
    seen.add(row.varietyId)
  }

  if (hasUnspecified) {
    varieties.push({ id: null, label: UNSPECIFIED_VARIETY_LABEL })
  }

  return varieties
}

function buildStockSizes(
  catalogSizes: Commodity['sizes'],
  aggregateRows: AggregateRow[],
  sizeLabelsById: Map<string, string>,
): StockSummaryLabel[] {
  const stockSizeIds = new Set(aggregateRows.map((row) => row.commoditySizeId))
  const sizes: StockSummaryLabel[] = []
  const seen = new Set<string>()

  for (const size of catalogSizes) {
    if (!size.active && !stockSizeIds.has(size.id)) continue
    sizes.push({
      id: size.id,
      label: size.name.trim() || size.id,
    })
    seen.add(size.id)
  }

  for (const sizeId of stockSizeIds) {
    if (seen.has(sizeId)) continue
    sizes.push({
      id: sizeId,
      label: sizeLabelsById.get(sizeId) ?? sizeId,
    })
    seen.add(sizeId)
  }

  return sizes
}

function aggregateIncomingLots(
  entries: DaybookItem[],
  commodityId: string,
): { rows: AggregateRow[]; varietyLabelsById: Map<string, string>; sizeLabelsById: Map<string, string> } {
  const byKey = new Map<string, AggregateRow>()
  const varietyLabelsById = new Map<string, string>()
  const sizeLabelsById = new Map<string, string>()

  for (const entry of entries) {
    if (entry.kind !== 'incoming') continue
    if (entry.status !== 'posted') continue
    if (entry.commodityId !== commodityId) continue

    if (entry.varietyId != null && entry.varietyLabel) {
      varietyLabelsById.set(entry.varietyId, entry.varietyLabel)
    }

    for (const lot of entry.lots) {
      sizeLabelsById.set(lot.commoditySizeId, lot.sizeLabel)
      const row: AggregateRow = {
        varietyId: entry.varietyId,
        commoditySizeId: lot.commoditySizeId,
        stockFilterOptionId: entry.stockFilterOptionId,
        current: lot.currentQuantity,
        initial: lot.initialQuantity,
        outgoing: Math.max(lot.initialQuantity - lot.currentQuantity, 0),
      }
      const key = cellKey(row)
      const existing = byKey.get(key)
      if (existing) {
        existing.current += row.current
        existing.initial += row.initial
        existing.outgoing += row.outgoing
      } else {
        byKey.set(key, row)
      }
    }
  }

  return {
    rows: [...byKey.values()],
    varietyLabelsById,
    sizeLabelsById,
  }
}

/**
 * Lifetime variety×size stock matrix from posted incoming lots
 * (mirrors server `getFarmerStockSummary`).
 */
export function buildFarmerStockSummary({
  entries,
  commodity,
  stockFilterEnabled,
  stockFilters,
}: BuildFarmerStockSummaryInput): FarmerStockSummary {
  const { rows, varietyLabelsById, sizeLabelsById } = aggregateIncomingLots(
    entries,
    commodity.id,
  )

  const cells: StockSummaryCell[] = rows.map((row) => ({
    stockFilterOptionId: row.stockFilterOptionId,
    varietyId: row.varietyId,
    commoditySizeId: row.commoditySizeId,
    current: row.current,
    initial: row.initial,
    outgoing: row.outgoing,
  }))

  return {
    commodityId: commodity.id,
    stockFilterEnabled,
    stockFilters: stockFilterEnabled ? stockFilters : [],
    sizes: buildStockSizes(commodity.sizes, rows, sizeLabelsById),
    varieties: buildStockVarieties(
      commodity.varieties,
      rows,
      varietyLabelsById,
    ),
    cells,
    totals: sumStockTotals(cells),
  }
}
