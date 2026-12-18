import type { IncomingReportQuantityMode } from '@/features/incoming-report/types'
import type {
  IncomingGatePassLotDetails,
  IncomingGatePassSummary,
} from '@/features/incoming/types'
import type { Commodity } from '@/features/settings/types'

const bagFormatter = new Intl.NumberFormat('en-IN')

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const longDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
})

export const EMPTY_VALUE = '—'

export function formatBags(value: number): string {
  return bagFormatter.format(value)
}

function parseEntryDate(value: string): Date | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(date.getTime()) ? null : date
}

const formattedDateCache = new Map<string, string>()

/** `YYYY-MM-DD` -> `18 Dec 2026` (en-IN). */
export function formatReportDate(value: string): string {
  const cached = formattedDateCache.get(value)
  if (cached != null) return cached
  const date = parseEntryDate(value)
  const formatted = date ? shortDateFormatter.format(date) : EMPTY_VALUE
  formattedDateCache.set(value, formatted)
  return formatted
}

function searchableDateStrings(value: string): string[] {
  const date = parseEntryDate(value)
  if (!date) return []
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  return [
    shortDateFormatter.format(date),
    longDateFormatter.format(date),
    value.slice(0, 10),
    `${dd}/${mm}/${date.getFullYear()}`,
  ]
}

export function getPassTypeLabel(
  pass: Pick<IncomingGatePassSummary, 'isStockTransfer'>,
): 'RECEIPT' | 'Incoming-transfer' {
  return pass.isStockTransfer ? 'Incoming-transfer' : 'RECEIPT'
}

export function getPassStatusLabel(
  pass: Pick<IncomingGatePassSummary, 'status'>,
): 'Posted' | 'Voided' {
  return pass.status === 'voided' ? 'Voided' : 'Posted'
}

/** Distinct, non-empty lot numbers joined with commas, or an em dash. */
export function getPassMarka(pass: Pick<IncomingGatePassSummary, 'lots'>): string {
  const marks = new Set<string>()
  for (const lot of pass.lots) {
    const value = lot.lotNumber?.trim()
    if (value) marks.add(value)
  }
  return marks.size > 0 ? Array.from(marks).join(', ') : EMPTY_VALUE
}

export function getLotQuantity(
  lot: Pick<IncomingGatePassLotDetails, 'initialQuantity' | 'currentQuantity'>,
  mode: IncomingReportQuantityMode,
): number {
  return mode === 'initial' ? lot.initialQuantity : lot.currentQuantity
}

export type SizeLocationLine = {
  quantity: number
  locationLabel: string
}

export type IncomingReportRowIndex = {
  /** sizeLabel -> total quantity for the active quantity mode. */
  sizeTotals: Map<string, number>
  /** sizeLabel -> per-location quantity lines (only lots with quantity > 0). */
  sizeLocations: Map<string, SizeLocationLine[]>
  totalBags: number
  marka: string
  /** Distinct location labels, joined for display / search. */
  locations: string
  /** Lower-cased haystack used by the toolbar search. */
  searchText: string
}

/** Pre-computed per-pass lookups keyed by gate pass id. */
export type IncomingReportIndex = Map<string, IncomingReportRowIndex>

export const EMPTY_ROW_INDEX: IncomingReportRowIndex = {
  sizeTotals: new Map(),
  sizeLocations: new Map(),
  totalBags: 0,
  marka: EMPTY_VALUE,
  locations: '',
  searchText: '',
}

function buildRowIndex(
  pass: IncomingGatePassSummary,
  mode: IncomingReportQuantityMode,
): IncomingReportRowIndex {
  const sizeTotals = new Map<string, number>()
  const locationsBySize = new Map<string, Map<string, number>>()
  const locationLabels = new Set<string>()
  const sizeLabels = new Set<string>()
  let totalBags = 0

  for (const lot of pass.lots) {
    const size = lot.sizeLabel.trim()
    const location = lot.locationLabel?.trim() ?? ''
    if (location) locationLabels.add(location)
    if (size) sizeLabels.add(size)

    const quantity = getLotQuantity(lot, mode)
    if (!size || quantity <= 0) continue

    totalBags += quantity
    sizeTotals.set(size, (sizeTotals.get(size) ?? 0) + quantity)

    let byLocation = locationsBySize.get(size)
    if (!byLocation) {
      byLocation = new Map()
      locationsBySize.set(size, byLocation)
    }
    const locationKey = location || EMPTY_VALUE
    byLocation.set(locationKey, (byLocation.get(locationKey) ?? 0) + quantity)
  }

  const sizeLocations = new Map<string, SizeLocationLine[]>()
  for (const [size, byLocation] of locationsBySize) {
    sizeLocations.set(
      size,
      Array.from(byLocation, ([locationLabel, quantity]) => ({
        locationLabel,
        quantity,
      })),
    )
  }

  const marka = getPassMarka(pass)
  const locations = Array.from(locationLabels).join(', ')

  const searchText = [
    pass.farmerName,
    pass.accountNumber,
    pass.farmerAddress,
    pass.farmerPhone,
    String(pass.gatePassNumber),
    `#${pass.gatePassNumber}`,
    pass.manualParchiNumber,
    ...searchableDateStrings(pass.entryDate),
    pass.displayDate,
    getPassStatusLabel(pass),
    getPassTypeLabel(pass),
    pass.truckNumber,
    pass.commodityLabel,
    pass.varietyLabel,
    pass.stockFilterLabel,
    marka === EMPTY_VALUE ? '' : marka,
    locations,
    ...sizeLabels,
    pass.createdByName,
    pass.remarks,
    pass.status === 'voided' ? pass.voidedReason : null,
  ]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ')
    .toLowerCase()

  return {
    sizeTotals,
    sizeLocations,
    totalBags,
    marka,
    locations,
    searchText,
  }
}

export function buildIncomingReportIndex(
  passes: IncomingGatePassSummary[],
  mode: IncomingReportQuantityMode,
): IncomingReportIndex {
  const index: IncomingReportIndex = new Map()
  for (const pass of passes) {
    index.set(pass.id, buildRowIndex(pass, mode))
  }
  return index
}

export function getRowIndex(
  index: IncomingReportIndex,
  pass: Pick<IncomingGatePassSummary, 'id'>,
): IncomingReportRowIndex {
  return index.get(pass.id) ?? EMPTY_ROW_INDEX
}

export function getRowSizeQuantity(
  index: IncomingReportIndex,
  pass: Pick<IncomingGatePassSummary, 'id'>,
  size: string,
): number {
  return getRowIndex(index, pass).sizeTotals.get(size) ?? 0
}

export function getRowTotalBags(
  index: IncomingReportIndex,
  pass: Pick<IncomingGatePassSummary, 'id'>,
): number {
  return getRowIndex(index, pass).totalBags
}

export function sumSizeColumn(
  rows: IncomingGatePassSummary[],
  index: IncomingReportIndex,
  size: string,
): number {
  let total = 0
  for (const row of rows) total += getRowSizeQuantity(index, row, size)
  return total
}

export function sumTotalBags(
  rows: IncomingGatePassSummary[],
  index: IncomingReportIndex,
): number {
  let total = 0
  for (const row of rows) total += getRowTotalBags(index, row)
  return total
}

export function sumTotalWeight(rows: IncomingGatePassSummary[]): number {
  let total = 0
  for (const row of rows) total += row.totalWeight ?? 0
  return total
}

/** One pass over the rows computing every size footer total. */
export function buildSizeFooterTotals(
  rows: IncomingGatePassSummary[],
  index: IncomingReportIndex,
  sizeColumns: string[],
): Record<string, number> {
  const totals: Record<string, number> = Object.fromEntries(
    sizeColumns.map((size) => [size, 0]),
  )
  for (const row of rows) {
    const sizeTotals = getRowIndex(index, row).sizeTotals
    for (const size of sizeColumns) {
      totals[size] = (totals[size] ?? 0) + (sizeTotals.get(size) ?? 0)
    }
  }
  return totals
}

/** Sizes that hold stock in the active mode, in first-seen order. */
export function collectSizeLabels(
  passes: IncomingGatePassSummary[],
  mode: IncomingReportQuantityMode,
): string[] {
  const sizes = new Set<string>()
  for (const pass of passes) {
    for (const lot of pass.lots) {
      const name = lot.sizeLabel.trim()
      if (!name || name === EMPTY_VALUE) continue
      if (getLotQuantity(lot, mode) > 0) sizes.add(name)
    }
  }
  return Array.from(sizes)
}

/** Prefer the commodity catalog order; append sizes only present on passes. */
export function orderSizeLabels(
  sizes: string[],
  commodities: Commodity[],
): string[] {
  const present = new Set(sizes)
  const ordered: string[] = []
  const seen = new Set<string>()

  for (const commodity of commodities) {
    for (const size of commodity.sizes) {
      const name = size.name.trim()
      if (!name || seen.has(name) || !present.has(name)) continue
      ordered.push(name)
      seen.add(name)
    }
  }
  for (const size of sizes) {
    if (seen.has(size)) continue
    ordered.push(size)
    seen.add(size)
  }
  return ordered
}

export function hasAnyMarka(
  passes: IncomingGatePassSummary[],
  index: IncomingReportIndex,
): boolean {
  return passes.some((pass) => getRowIndex(index, pass).marka !== EMPTY_VALUE)
}

export function hasAnyWeight(passes: IncomingGatePassSummary[]): boolean {
  return passes.some((pass) => pass.totalWeight != null)
}

/** Every whitespace-separated token must appear in the row's search text. */
export function filterPassesBySearch(
  passes: IncomingGatePassSummary[],
  index: IncomingReportIndex,
  query: string | undefined,
): IncomingGatePassSummary[] {
  const tokens = (query ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  if (tokens.length === 0) return passes

  return passes.filter((pass) => {
    const haystack = getRowIndex(index, pass).searchText
    return tokens.every((token) => haystack.includes(token))
  })
}

export function formatWeight(value: number | null | undefined): string {
  if (value == null) return EMPTY_VALUE
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(
    value,
  )
}
