import type { Commodity } from '@/features/settings/types'
import type {
  StockTransferLotDetails,
  StockTransferSummary,
} from '@/features/transfer-stock/types'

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

export function getLotQuantity(
  lot: Pick<StockTransferLotDetails, 'quantity'>,
): number {
  return lot.quantity
}

/** Transfer row plus the 1-based serial number assigned after the report loads. */
export type TransferStockReportRow = StockTransferSummary & { serialNo: number }

export function getTransferStockReportRowId(
  row: Pick<StockTransferSummary, 'id'>,
): string {
  return row.id
}

/** `row.varietyLabel`, trimmed; blank when the transfer has no variety. */
export function getTransferStockVariety(
  row: Pick<StockTransferSummary, 'varietyLabel'>,
): string {
  return row.varietyLabel?.trim() || ''
}

function uniqueSorted<T extends string | number>(values: T[]): T[] {
  return Array.from(new Set(values)).sort((a, b) =>
    typeof a === 'number' && typeof b === 'number'
      ? a - b
      : String(a).localeCompare(String(b), 'en-IN', { numeric: true }),
  )
}

/** Unique source gate pass numbers across the transfer's lots, e.g. `12, 18`. */
export function getSourceGatePassNos(
  row: Pick<StockTransferSummary, 'lots'>,
): string {
  const numbers = row.lots
    .map((lot) => lot.sourceGatePassNumber)
    .filter((value): value is number => typeof value === 'number')
  return uniqueSorted(numbers).join(', ')
}

/** Unique non-empty lot numbers (custom marka) joined by `, `. */
export function getCustomMarka(row: Pick<StockTransferSummary, 'lots'>): string {
  const markas = row.lots
    .map((lot) => lot.lotNumber?.trim() ?? '')
    .filter((value) => value.length > 0)
  return uniqueSorted(markas).join(', ')
}

/** Drops a trailing quantity from a location label, e.g. `A-1 (20)` -> `A-1`, `A-1 : 20` -> `A-1`. */
export function stripLocationQuantity(label: string): string {
  return label
    .trim()
    .replace(/\s*\(\s*\d[\d,.]*\s*\)\s*$/, '')
    .replace(/\s*[:×]\s*\d[\d,.]*\s*$/, '')
    .replace(/\s+x\s*\d[\d,.]*\s*$/i, '')
    .trim()
}

export type SizeLocationLine = {
  quantity: number
  /** Location without any trailing quantity; blank when unknown. */
  locationLabel: string
  sourceGatePassNumber: number | null
}

export type TransferStockReportRowIndex = {
  /** sizeLabel -> total quantity across the row's lots. */
  sizeTotals: Map<string, number>
  /** sizeLabel -> per location / source gate pass lines (only lots with quantity > 0). */
  sizeLocations: Map<string, SizeLocationLine[]>
  totalBags: number
  /** Lower-cased haystack used by the toolbar search. */
  searchText: string
}

/** Pre-computed per-row lookups keyed by `getTransferStockReportRowId`. */
export type TransferStockReportIndex = Map<string, TransferStockReportRowIndex>

export const EMPTY_ROW_INDEX: TransferStockReportRowIndex = {
  sizeTotals: new Map(),
  sizeLocations: new Map(),
  totalBags: 0,
  searchText: '',
}

function buildRowIndex(row: StockTransferSummary): TransferStockReportRowIndex {
  const sizeTotals = new Map<string, number>()
  const linesBySize = new Map<string, Map<string, SizeLocationLine>>()
  const sizeLabels = new Set<string>()
  const lotNumbers = new Set<string>()
  const locationLabels = new Set<string>()
  let totalBags = 0

  for (const lot of row.lots) {
    const size = lot.sizeLabel.trim()
    if (size) sizeLabels.add(size)
    const lotNumber = lot.lotNumber?.trim()
    if (lotNumber) lotNumbers.add(lotNumber)

    const quantity = getLotQuantity(lot)
    if (!size || quantity <= 0) continue

    const location = stripLocationQuantity(lot.locationLabel ?? '')
    if (location) locationLabels.add(location)

    totalBags += quantity
    sizeTotals.set(size, (sizeTotals.get(size) ?? 0) + quantity)

    let lines = linesBySize.get(size)
    if (!lines) {
      lines = new Map()
      linesBySize.set(size, lines)
    }
    const sourceGatePassNumber =
      typeof lot.sourceGatePassNumber === 'number'
        ? lot.sourceGatePassNumber
        : null
    const lineKey = `${location}\0${sourceGatePassNumber ?? ''}`
    const existing = lines.get(lineKey)
    if (existing) {
      existing.quantity += quantity
    } else {
      lines.set(lineKey, {
        quantity,
        locationLabel: location,
        sourceGatePassNumber,
      })
    }
  }

  const sizeLocations = new Map<string, SizeLocationLine[]>()
  for (const [size, lines] of linesBySize) {
    sizeLocations.set(size, Array.from(lines.values()))
  }

  const sourceGatePassNos = getSourceGatePassNos(row)

  const searchText = [
    row.fromFarmerName,
    row.fromAccountNumber,
    row.fromAddress,
    row.fromPhone,
    row.toFarmerName,
    row.toAccountNumber,
    row.toAddress,
    row.toPhone,
    getTransferStockVariety(row),
    row.commodityLabel,
    row.truckNumber,
    row.remarks,
    String(row.transferNumber),
    `#${row.transferNumber}`,
    sourceGatePassNos,
    ...Array.from(lotNumbers),
    ...Array.from(sizeLabels),
    ...Array.from(locationLabels),
    row.createdByName,
    ...searchableDateStrings(row.entryDate),
    row.displayDate,
  ]
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(' ')
    .toLowerCase()

  return {
    sizeTotals,
    sizeLocations,
    totalBags,
    searchText,
  }
}

export function buildTransferStockReportIndex(
  passes: StockTransferSummary[],
): TransferStockReportIndex {
  const index: TransferStockReportIndex = new Map()
  for (const pass of passes) {
    index.set(getTransferStockReportRowId(pass), buildRowIndex(pass))
  }
  return index
}

export function getRowIndex(
  index: TransferStockReportIndex,
  pass: Pick<StockTransferSummary, 'id'>,
): TransferStockReportRowIndex {
  return index.get(getTransferStockReportRowId(pass)) ?? EMPTY_ROW_INDEX
}

export function getRowSizeQuantity(
  index: TransferStockReportIndex,
  pass: Pick<StockTransferSummary, 'id'>,
  size: string,
): number {
  return getRowIndex(index, pass).sizeTotals.get(size) ?? 0
}

export function getRowTotalBags(
  index: TransferStockReportIndex,
  pass: Pick<StockTransferSummary, 'id'>,
): number {
  return getRowIndex(index, pass).totalBags
}

export function sumSizeColumn(
  rows: StockTransferSummary[],
  index: TransferStockReportIndex,
  size: string,
): number {
  let total = 0
  for (const row of rows) total += getRowSizeQuantity(index, row, size)
  return total
}

export function sumTotalBags(
  rows: StockTransferSummary[],
  index: TransferStockReportIndex,
): number {
  let total = 0
  for (const row of rows) total += getRowTotalBags(index, row)
  return total
}

export function sumTotalWeight(rows: StockTransferSummary[]): number {
  let total = 0
  for (const row of rows) total += row.totalWeight ?? 0
  return total
}

/** One pass over the rows computing every size footer total. */
export function buildSizeFooterTotals(
  rows: StockTransferSummary[],
  index: TransferStockReportIndex,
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

/** Sizes that hold stock on at least one lot, in first-seen order. */
export function collectSizeLabels(passes: StockTransferSummary[]): string[] {
  const sizes = new Set<string>()
  for (const pass of passes) {
    for (const lot of pass.lots) {
      const name = lot.sizeLabel.trim()
      if (!name || name === EMPTY_VALUE) continue
      if (getLotQuantity(lot) > 0) sizes.add(name)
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

/** Size columns present in the data, ordered by the commodity catalog when known. */
export function collectSizeColumns(
  passes: StockTransferSummary[],
  commodities: Commodity[] = [],
): string[] {
  return orderSizeLabels(collectSizeLabels(passes), commodities)
}

export function hasAnyWeight(passes: StockTransferSummary[]): boolean {
  return passes.some((pass) => pass.totalWeight != null)
}

/** Every whitespace-separated token must appear in the row's search text. */
export function filterRowsBySearch<T extends StockTransferSummary>(
  passes: T[],
  index: TransferStockReportIndex,
  query: string | undefined,
): T[] {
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
