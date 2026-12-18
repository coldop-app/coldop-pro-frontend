import type {
  OutgoingGatePassLotDetails,
  OutgoingGatePassSummary,
} from '@/features/outgoing/types'

/**
 * A report row. When grouping by variety, multi-variety passes are split into
 * one row per variety; `varietySlice` then holds that row's variety label.
 */
export type OutgoingReportTableRow = OutgoingGatePassSummary & {
  varietySlice?: string
}

const ROW_ID_SEPARATOR = '\u001f'

/** Row id; unique per variety slice when a pass has been split. */
export function getOutgoingReportRowId(
  row: Pick<OutgoingReportTableRow, 'id' | 'varietySlice'>,
): string {
  return row.varietySlice != null
    ? `${row.id}${ROW_ID_SEPARATOR}${row.varietySlice}`
    : row.id
}

function lotVarietyLabel(
  lot: Pick<OutgoingGatePassLotDetails, 'varietyLabel'>,
): string {
  return lot.varietyLabel?.trim() ?? ''
}

/** Distinct, non-empty lot varieties joined with commas, or `''`. */
export function getLotVarieties(
  lots: Pick<OutgoingGatePassLotDetails, 'varietyLabel'>[],
): string {
  const varieties = new Set<string>()
  for (const lot of lots) {
    const label = lotVarietyLabel(lot)
    if (label) varieties.add(label)
  }
  return Array.from(varieties).join(', ')
}

/** Variety text for a row: its slice when split, otherwise all lot varieties. */
export function getOutgoingReportVariety(
  row: Pick<OutgoingReportTableRow, 'lots' | 'varietySlice'>,
): string {
  if (row.varietySlice != null) return row.varietySlice
  return getLotVarieties(row.lots)
}

/**
 * When `splitByVariety` is set, split passes holding several varieties into one
 * row per variety (lots filtered to it, totals recomputed). Other passes are
 * returned unchanged.
 */
export function expandOutgoingReportRowsByVariety(
  rows: OutgoingGatePassSummary[],
  splitByVariety: boolean,
): OutgoingReportTableRow[] {
  if (!splitByVariety) return rows

  const expanded: OutgoingReportTableRow[] = []
  for (const row of rows) {
    const byVariety = new Map<string, OutgoingGatePassLotDetails[]>()
    for (const lot of row.lots) {
      const label = lotVarietyLabel(lot)
      const group = byVariety.get(label)
      if (group) group.push(lot)
      else byVariety.set(label, [lot])
    }

    if (byVariety.size <= 1) {
      expanded.push(row)
      continue
    }

    for (const [variety, lots] of byVariety) {
      let totalBags = 0
      let weight = 0
      let hasWeight = false
      for (const lot of lots) {
        totalBags += lot.quantity
        if (lot.weight != null) {
          weight += lot.weight
          hasWeight = true
        }
      }
      expanded.push({
        ...row,
        lots,
        totalBags,
        totalWeight: hasWeight ? weight : null,
        varietySlice: variety,
      })
    }
  }
  return expanded
}
