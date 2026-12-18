import type { DaybookItem } from '@/features/daybook/types'
import type { StockMetric } from '@/features/people/types'

export type StockSummaryBreakdownLine = {
  size: string
  location: string
  lotNumber: string | null
  quantity: number
  gatePassNumber: number
  manualParchiNumber: string | null
  referenceGatePassNumber?: number
}

type BuildStockSummaryCellBreakdownInput = {
  entries: DaybookItem[]
  metric: StockMetric
  commodityId: string
  varietyId: string | null
  commoditySizeId: string
  stockFilterOptionId: string | null
}

function matchesStockFilter(
  entryFilterId: string | null,
  stockFilterOptionId: string | null,
): boolean {
  if (stockFilterOptionId == null) return true
  return entryFilterId === stockFilterOptionId
}

function matchesVariety(
  entryVarietyId: string | null,
  selectedVarietyId: string | null,
): boolean {
  if (selectedVarietyId == null) return entryVarietyId == null
  return entryVarietyId === selectedVarietyId
}

function lotQuantity(
  initialQuantity: number,
  currentQuantity: number,
  metric: StockMetric,
): number {
  if (metric === 'initial') return initialQuantity
  if (metric === 'current') return currentQuantity
  return Math.max(initialQuantity - currentQuantity, 0)
}

function sortLines(
  lines: StockSummaryBreakdownLine[],
): StockSummaryBreakdownLine[] {
  return [...lines].sort((a, b) => {
    const passDiff = a.gatePassNumber - b.gatePassNumber
    if (passDiff !== 0) return passDiff
    return a.location.localeCompare(b.location)
  })
}

function buildIncomingLines(
  input: BuildStockSummaryCellBreakdownInput,
): StockSummaryBreakdownLine[] {
  const lines: StockSummaryBreakdownLine[] = []

  for (const entry of input.entries) {
    if (entry.kind !== 'incoming') continue
    if (entry.status !== 'posted') continue
    if (entry.commodityId !== input.commodityId) continue
    if (!matchesVariety(entry.varietyId, input.varietyId)) continue
    if (!matchesStockFilter(entry.stockFilterOptionId, input.stockFilterOptionId)) {
      continue
    }

    for (const lot of entry.lots) {
      if (lot.commoditySizeId !== input.commoditySizeId) continue
      const quantity = lotQuantity(
        lot.initialQuantity,
        lot.currentQuantity,
        input.metric,
      )
      if (quantity <= 0) continue

      lines.push({
        size: lot.sizeLabel,
        location: lot.locationLabel || '—',
        lotNumber: lot.lotNumber,
        quantity,
        gatePassNumber: entry.gatePassNumber,
        manualParchiNumber: entry.manualParchiNumber,
      })
    }
  }

  return sortLines(lines)
}

function buildOutgoingLines(
  input: BuildStockSummaryCellBreakdownInput,
): StockSummaryBreakdownLine[] {
  const lines: StockSummaryBreakdownLine[] = []

  for (const entry of input.entries) {
    if (entry.kind !== 'outgoing') continue
    if (entry.status !== 'posted') continue
    if (entry.commodityId !== input.commodityId) continue
    if (!matchesStockFilter(entry.stockFilterOptionId, input.stockFilterOptionId)) {
      continue
    }

    for (const lot of entry.lots) {
      if (lot.commoditySizeId !== input.commoditySizeId) continue
      if (!matchesVariety(lot.varietyId, input.varietyId)) continue
      if (lot.quantity <= 0) continue

      lines.push({
        size: lot.sizeLabel,
        location: lot.locationLabel || '—',
        lotNumber: lot.lotNumber,
        quantity: lot.quantity,
        gatePassNumber: entry.gatePassNumber,
        manualParchiNumber: entry.manualParchiNumber,
        referenceGatePassNumber: lot.sourceGatePassNumber,
      })
    }
  }

  return sortLines(lines)
}

/** Lot-level lines for one stock-summary cell (variety × size × metric). */
export function buildStockSummaryCellBreakdown(
  input: BuildStockSummaryCellBreakdownInput,
): StockSummaryBreakdownLine[] {
  if (input.metric === 'outgoing') {
    return buildOutgoingLines(input)
  }
  return buildIncomingLines(input)
}
