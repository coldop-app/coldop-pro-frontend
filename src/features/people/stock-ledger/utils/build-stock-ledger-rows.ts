import type { DaybookItem } from '@/features/daybook/types'
import {
  collectUniqueBagSizes,
  getGatePassSizeQuantity,
  getGatePassTotalBags,
  getOutgoingSizeQuantityForVariety,
  getOutgoingVarietyBreakdown,
  sumSizeColumn,
} from '@/features/people/stock-ledger/utils/gate-pass-table-helpers'

export type StockLedgerRowKind = 'gate-pass' | 'opening-balance'
export type StockLedgerSectionMode = 'incoming' | 'outgoing'

export type StockLedgerTableRow = {
  entry: DaybookItem | null
  runningTotal: number
  rowBags: number
  kind: StockLedgerRowKind
  sizeTotals?: Record<string, number>
  /** Set when an outgoing gate pass is split into one row per variety. */
  varietySlice?: string
}

export type BuildStockLedgerSectionsOptions = {
  splitOutgoingByVariety?: boolean
}

export type StockLedgerSections = {
  incoming: StockLedgerTableRow[]
  outgoing: StockLedgerTableRow[]
  incomingClosingBalance: number
}

export function getStockLedgerRowBagTotal(row: StockLedgerTableRow): number {
  if (row.kind === 'opening-balance') {
    if (!row.sizeTotals) return 0
    return Object.values(row.sizeTotals).reduce((sum, value) => sum + value, 0)
  }
  return row.rowBags
}

export function getStockLedgerRowSizeQuantity(
  row: StockLedgerTableRow,
  size: string,
): number {
  if (row.kind === 'opening-balance') {
    return row.sizeTotals?.[size] ?? 0
  }
  if (!row.entry) return 0

  if (row.varietySlice && row.entry.kind === 'outgoing') {
    return getOutgoingSizeQuantityForVariety(row.entry, size, row.varietySlice) ?? 0
  }

  return getGatePassSizeQuantity(row.entry, size) ?? 0
}

export function sumStockLedgerRowSizeColumn(
  rows: StockLedgerTableRow[],
  size: string,
): number {
  return rows.reduce((sum, row) => sum + getStockLedgerRowSizeQuantity(row, size), 0)
}

export function getStockLedgerRowKey(row: StockLedgerTableRow): string {
  if (row.kind === 'opening-balance') return 'opening-balance'

  const baseKey = row.entry?.id ?? `gate-pass-${row.entry?.gatePassNumber ?? 'unknown'}`
  if (row.varietySlice) return `${baseKey}:${row.varietySlice}`
  return baseKey
}

function getEntrySortTimestamp(entry: DaybookItem): number {
  const timestamp = Date.parse(`${entry.entryDate}T00:00:00`)
  return Number.isFinite(timestamp) ? timestamp : 0
}

function sortEntriesOldestFirst(entries: DaybookItem[]): DaybookItem[] {
  return [...entries].sort((left, right) => {
    const leftTimestamp = getEntrySortTimestamp(left)
    const rightTimestamp = getEntrySortTimestamp(right)
    if (leftTimestamp !== rightTimestamp) return leftTimestamp - rightTimestamp
    return left.gatePassNumber - right.gatePassNumber
  })
}

export function splitStockLedgerEntries(entries: DaybookItem[]): {
  incoming: DaybookItem[]
  outgoing: DaybookItem[]
} {
  const posted = entries.filter((entry) => entry.status === 'posted')
  return {
    incoming: sortEntriesOldestFirst(
      posted.filter((entry) => entry.kind === 'incoming'),
    ),
    outgoing: sortEntriesOldestFirst(
      posted.filter((entry) => entry.kind === 'outgoing'),
    ),
  }
}

export function buildStockLedgerRows(
  entries: DaybookItem[],
  mode: StockLedgerSectionMode,
  startingBalance = 0,
  options: BuildStockLedgerSectionsOptions = {},
): StockLedgerTableRow[] {
  let runningTotal = startingBalance
  const rows: StockLedgerTableRow[] = []

  for (const entry of entries) {
    if (
      mode === 'outgoing' &&
      options.splitOutgoingByVariety &&
      entry.kind === 'outgoing'
    ) {
      const breakdown = getOutgoingVarietyBreakdown(entry)

      if (breakdown.length > 1) {
        for (const line of breakdown) {
          runningTotal -= line.quantity
          rows.push({
            entry,
            runningTotal,
            rowBags: line.quantity,
            kind: 'gate-pass',
            varietySlice: line.variety,
          })
        }
        continue
      }

      const varietySlice =
        breakdown.length === 1 ? breakdown[0]!.variety : undefined
      const rowBags = getGatePassTotalBags(entry)
      runningTotal -= rowBags
      rows.push({
        entry,
        runningTotal,
        rowBags,
        kind: 'gate-pass',
        ...(varietySlice ? { varietySlice } : {}),
      })
      continue
    }

    const rowBags = getGatePassTotalBags(entry)
    if (mode === 'incoming') {
      runningTotal += rowBags
    } else {
      runningTotal -= rowBags
    }

    rows.push({
      entry,
      runningTotal,
      rowBags,
      kind: 'gate-pass',
    })
  }

  return rows
}

function buildOpeningBalanceRow(
  incomingEntries: DaybookItem[],
  closingBalance: number,
): StockLedgerTableRow {
  const sizes = collectUniqueBagSizes(incomingEntries)
  const sizeTotals: Record<string, number> = {}

  for (const size of sizes) {
    const total = sumSizeColumn(incomingEntries, size)
    if (total > 0) sizeTotals[size] = total
  }

  return {
    entry: null,
    runningTotal: closingBalance,
    rowBags: 0,
    kind: 'opening-balance',
    sizeTotals,
  }
}

export function buildStockLedgerSections(
  entries: DaybookItem[],
  options: BuildStockLedgerSectionsOptions = {},
): StockLedgerSections {
  const { incoming, outgoing } = splitStockLedgerEntries(entries)
  const incomingRows = buildStockLedgerRows(incoming, 'incoming')
  const incomingClosingBalance =
    incomingRows.length > 0
      ? incomingRows[incomingRows.length - 1]!.runningTotal
      : 0
  const outgoingGatePassRows = buildStockLedgerRows(
    outgoing,
    'outgoing',
    incomingClosingBalance,
    options,
  )
  const openingBalanceRow =
    incomingRows.length > 0 && outgoingGatePassRows.length > 0
      ? buildOpeningBalanceRow(incoming, incomingClosingBalance)
      : null
  const outgoingRows = openingBalanceRow
    ? [openingBalanceRow, ...outgoingGatePassRows]
    : outgoingGatePassRows

  return {
    incoming: incomingRows,
    outgoing: outgoingRows,
    incomingClosingBalance,
  }
}
