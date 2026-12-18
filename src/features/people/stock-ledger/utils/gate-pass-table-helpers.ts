import type { DaybookItem } from '@/features/daybook/types'
import type { Commodity } from '@/features/settings/types'

export type GatePassSizeQuantityLine = {
  quantity: number
  locationLabel: string
}

export type OutgoingVarietyBreakdownLine = {
  variety: string
  quantity: number
}

function formatQuantity(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value)
}

export function collectUniqueBagSizes(rows: DaybookItem[]): string[] {
  const sizes = new Set<string>()

  for (const row of rows) {
    for (const lot of row.lots) {
      const name = lot.sizeLabel.trim()
      if (name && name !== '—') sizes.add(name)
    }
  }

  return Array.from(sizes)
}

/** Prefer catalog size order; append any sizes only present on passes. */
export function orderBagSizes(sizes: string[], commodities: Commodity[]): string[] {
  const preferred: string[] = []
  const seen = new Set<string>()

  for (const commodity of commodities) {
    for (const size of commodity.sizes) {
      const name = size.name.trim()
      if (!name || seen.has(name)) continue
      if (!sizes.includes(name)) continue
      preferred.push(name)
      seen.add(name)
    }
  }

  for (const size of sizes) {
    if (seen.has(size)) continue
    preferred.push(size)
    seen.add(size)
  }

  return preferred
}

export function getGatePassVariety(entry: DaybookItem): string {
  if (entry.kind === 'incoming') {
    return entry.varietyLabel?.trim() || '—'
  }

  const varieties = [
    ...new Set(
      entry.lots
        .map((lot) => lot.varietyLabel?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ]

  if (varieties.length === 1) return varieties[0]!
  if (varieties.length > 1) return varieties.join(', ')
  return '—'
}

export function getGatePassStockFilter(entry: DaybookItem): string {
  return entry.stockFilterLabel?.trim() || '—'
}

export function getGatePassMarka(entry: DaybookItem): string {
  const marks = [
    ...new Set(
      entry.lots
        .map((lot) => lot.lotNumber?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ]
  return marks.length > 0 ? marks.join(', ') : '—'
}

export function getOutgoingVarietyBreakdown(
  entry: Extract<DaybookItem, { kind: 'outgoing' }>,
): OutgoingVarietyBreakdownLine[] {
  const totals = new Map<string, number>()

  for (const lot of entry.lots) {
    if (lot.quantity <= 0) continue
    const variety = lot.varietyLabel?.trim() || '—'
    totals.set(variety, (totals.get(variety) ?? 0) + lot.quantity)
  }

  return Array.from(totals.entries())
    .map(([variety, quantity]) => ({ variety, quantity }))
    .sort((left, right) => left.variety.localeCompare(right.variety))
}

export function getOutgoingSizeQuantityForVariety(
  entry: Extract<DaybookItem, { kind: 'outgoing' }>,
  size: string,
  variety: string,
): number | null {
  const normalizedSize = size.trim()
  let total = 0
  let found = false

  for (const lot of entry.lots) {
    if (lot.sizeLabel.trim() !== normalizedSize) continue
    if ((lot.varietyLabel?.trim() || '—') !== variety) continue
    found = true
    total += lot.quantity
  }

  return found ? total : null
}

export function getGatePassSizeQuantity(
  entry: DaybookItem,
  size: string,
): number | null {
  const normalizedSize = size.trim()
  if (!normalizedSize) return null

  let total = 0
  let found = false

  if (entry.kind === 'incoming') {
    for (const lot of entry.lots) {
      if (lot.sizeLabel.trim() !== normalizedSize) continue
      found = true
      total += lot.initialQuantity
    }
    return found ? total : null
  }

  for (const lot of entry.lots) {
    if (lot.sizeLabel.trim() !== normalizedSize) continue
    found = true
    total += lot.quantity
  }
  return found ? total : null
}

export function getGatePassSizeQuantityLines(
  entry: DaybookItem,
  size: string,
): GatePassSizeQuantityLine[] {
  const normalizedSize = size.trim()
  if (!normalizedSize) return []

  const merged = new Map<string, GatePassSizeQuantityLine>()

  if (entry.kind === 'incoming') {
    for (const lot of entry.lots) {
      if (lot.sizeLabel.trim() !== normalizedSize) continue
      const key = lot.locationLabel || '—'
      const existing = merged.get(key)
      if (existing) {
        existing.quantity += lot.initialQuantity
      } else {
        merged.set(key, {
          quantity: lot.initialQuantity,
          locationLabel: lot.locationLabel || '—',
        })
      }
    }
  } else {
    for (const lot of entry.lots) {
      if (lot.sizeLabel.trim() !== normalizedSize) continue
      const key = lot.locationLabel || '—'
      const existing = merged.get(key)
      if (existing) {
        existing.quantity += lot.quantity
      } else {
        merged.set(key, {
          quantity: lot.quantity,
          locationLabel: lot.locationLabel || '—',
        })
      }
    }
  }

  return Array.from(merged.values())
}

export function getOutgoingSizeQuantityLinesForVariety(
  entry: Extract<DaybookItem, { kind: 'outgoing' }>,
  size: string,
  variety: string,
): GatePassSizeQuantityLine[] {
  const normalizedSize = size.trim()
  const merged = new Map<string, GatePassSizeQuantityLine>()

  for (const lot of entry.lots) {
    if (lot.sizeLabel.trim() !== normalizedSize) continue
    if ((lot.varietyLabel?.trim() || '—') !== variety) continue
    const key = lot.locationLabel || '—'
    const existing = merged.get(key)
    if (existing) {
      existing.quantity += lot.quantity
    } else {
      merged.set(key, {
        quantity: lot.quantity,
        locationLabel: lot.locationLabel || '—',
      })
    }
  }

  return Array.from(merged.values())
}

export function getGatePassTotalBags(entry: DaybookItem): number {
  if (entry.kind === 'incoming') {
    return entry.lots.reduce((sum, lot) => sum + lot.initialQuantity, 0)
  }
  return entry.lots.reduce((sum, lot) => sum + lot.quantity, 0)
}

export function sumSizeColumn(rows: DaybookItem[], size: string): number {
  return rows.reduce((total, row) => {
    const quantity = getGatePassSizeQuantity(row, size)
    return total + (quantity ?? 0)
  }, 0)
}

export function formatOutgoingVarietyBreakdownForExport(
  entry: Extract<DaybookItem, { kind: 'outgoing' }>,
): string {
  const lines = getOutgoingVarietyBreakdown(entry)
  if (lines.length <= 1) return getGatePassVariety(entry)
  return lines
    .map((line) => `${line.variety} (${formatQuantity(line.quantity)})`)
    .join('\n')
}

export function hasAnyMarka(entries: DaybookItem[]): boolean {
  return entries.some((entry) =>
    entry.lots.some((lot) => Boolean(lot.lotNumber?.trim())),
  )
}
