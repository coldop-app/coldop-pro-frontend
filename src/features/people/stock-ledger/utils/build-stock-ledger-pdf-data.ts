import type { DaybookItem } from '@/features/daybook/types'
import type {
  FarmerDetail,
  FarmerGatePassCatalog,
  FarmerStats,
  FarmerStockSummary,
} from '@/features/people/types'
import type { StockLedgerSearch } from '@/features/people/stock-ledger/search'
import {
  getStockLedgerRowBagTotal,
  getStockLedgerRowSizeQuantity,
  sumStockLedgerRowSizeColumn,
  type StockLedgerSections,
  type StockLedgerTableRow,
} from '@/features/people/stock-ledger/utils/build-stock-ledger-rows'
import {
  formatOutgoingVarietyBreakdownForExport,
  getGatePassMarka,
  getGatePassSizeQuantityLines,
  getGatePassStockFilter,
  getGatePassVariety,
  getOutgoingSizeQuantityLinesForVariety,
} from '@/features/people/stock-ledger/utils/gate-pass-table-helpers'
import { buildFarmerStockSummary } from '@/features/people/utils/build-farmer-stock-summary'

const bagFormatter = new Intl.NumberFormat('en-IN')

function formatEntryDate(value: string) {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatGeneratedAt(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatSizeCell(
  row: StockLedgerTableRow,
  size: string,
  showLocation: boolean,
): string {
  const quantity = getStockLedgerRowSizeQuantity(row, size)
  if (quantity <= 0) return '—'

  if (row.kind === 'opening-balance' || !row.entry || !showLocation) {
    return bagFormatter.format(quantity)
  }

  const lines =
    row.varietySlice && row.entry.kind === 'outgoing'
      ? getOutgoingSizeQuantityLinesForVariety(row.entry, size, row.varietySlice)
      : getGatePassSizeQuantityLines(row.entry, size)

  if (lines.length === 0) {
    return bagFormatter.format(quantity)
  }

  return [
    bagFormatter.format(quantity),
    ...lines.map(
      (line) =>
        `(${bagFormatter.format(line.quantity)} · ${line.locationLabel})`,
    ),
  ].join('\n')
}

export type StockLedgerPdfRow = {
  date: string
  gatePass: string
  manualParchi: string
  variety: string
  stockFilter: string
  marka: string
  sizes: Record<string, string>
  rowBags: string
  rowBagsNumeric: number
  runningTotal: string
  runningTotalNumeric: number
  remarks: string
  isOpeningBalance?: boolean
}

export type StockLedgerPdfData = {
  farmer: {
    name: string
    accountNumber: string
    phoneNumber: string
    address: string
  }
  stats: FarmerStats
  filterSummary: string[]
  showStockFilter: boolean
  showMarka: boolean
  sizeColumns: string[]
  stockSummary: FarmerStockSummary | null
  incomingLedger: StockLedgerPdfRow[]
  outgoingLedger: StockLedgerPdfRow[]
  incomingFooterSizes: Record<string, number>
  outgoingFooterSizes: Record<string, number>
  incomingClosingBalance: number
  outgoingClosingBalance: number
  incomingFooterLabel: 'Total'
  outgoingFooterLabel: 'Closing Balance'
  generatedAt: string
}

function mapRow(
  row: StockLedgerTableRow,
  sizeColumns: string[],
  sectionMode: 'incoming' | 'outgoing',
  showLocation: boolean,
): StockLedgerPdfRow {
  if (row.kind === 'opening-balance') {
    return {
      date: 'Opening Balance',
      gatePass: '—',
      manualParchi: '—',
      variety: '—',
      stockFilter: '—',
      marka: '—',
      sizes: Object.fromEntries(
        sizeColumns.map((size) => [
          size,
          bagFormatter.format(getStockLedgerRowSizeQuantity(row, size)),
        ]),
      ),
      rowBags: bagFormatter.format(getStockLedgerRowBagTotal(row)),
      rowBagsNumeric: getStockLedgerRowBagTotal(row),
      runningTotal: bagFormatter.format(row.runningTotal),
      runningTotalNumeric: row.runningTotal,
      remarks: '—',
      isOpeningBalance: true,
    }
  }

  const entry = row.entry!
  const variety =
    row.varietySlice ??
    (entry.kind === 'outgoing'
      ? formatOutgoingVarietyBreakdownForExport(entry)
      : getGatePassVariety(entry))

  const prefix = sectionMode === 'incoming' ? '+' : '−'
  const rowBags = getStockLedgerRowBagTotal(row)

  return {
    date: formatEntryDate(entry.entryDate),
    gatePass: `#${entry.gatePassNumber.toLocaleString('en-IN')}${
      entry.isStockTransfer ? ' (Transfer)' : ''
    }`,
    manualParchi: entry.manualParchiNumber?.trim() || '—',
    variety,
    stockFilter: getGatePassStockFilter(entry),
    marka: getGatePassMarka(entry),
    sizes: Object.fromEntries(
      sizeColumns.map((size) => [
        size,
        formatSizeCell(row, size, showLocation),
      ]),
    ),
    rowBags: `${prefix}${bagFormatter.format(row.rowBags)}`,
    rowBagsNumeric: rowBags,
    runningTotal: bagFormatter.format(row.runningTotal),
    runningTotalNumeric: row.runningTotal,
    remarks: entry.remarks?.trim() || '—',
  }
}

export type BuildStockLedgerPdfDataInput = {
  farmer: FarmerDetail
  catalog: FarmerGatePassCatalog | undefined
  sections: StockLedgerSections
  sizeColumns: string[]
  stats: FarmerStats
  search: StockLedgerSearch
  showStockFilter: boolean
  showMarka: boolean
  showLocation?: boolean
  filteredEntries: DaybookItem[]
}

export function buildStockLedgerPdfData(
  input: BuildStockLedgerPdfDataInput,
): StockLedgerPdfData {
  const {
    farmer,
    catalog,
    sections,
    sizeColumns,
    stats,
    search,
    showStockFilter,
    showMarka,
    showLocation = true,
    filteredEntries,
  } = input

  const commodities = catalog?.commodities ?? []
  const selectedCommodity =
    commodities.find((c) => c.id === catalog?.defaultCommodityId) ??
    commodities[0]

  const stockSummary =
    selectedCommodity && catalog
      ? buildFarmerStockSummary({
          entries: filteredEntries,
          commodity: selectedCommodity,
          stockFilterEnabled: catalog.stockFilterEnabled,
          stockFilters: catalog.stockFilters,
        })
      : null

  const incomingGatePassRows = sections.incoming.filter((r) => r.kind === 'gate-pass')
  const outgoingGatePassRows = sections.outgoing.filter((r) => r.kind === 'gate-pass')
  const opening = sections.outgoing.find((r) => r.kind === 'opening-balance')

  const incomingFooterSizes = Object.fromEntries(
    sizeColumns.map((size) => [
      size,
      sumStockLedgerRowSizeColumn(incomingGatePassRows, size),
    ]),
  )

  const outgoingFooterSizes = Object.fromEntries(
    sizeColumns.map((size) => {
      const openingTotal = opening?.sizeTotals?.[size] ?? 0
      const outgoingTotal = sumStockLedgerRowSizeColumn(outgoingGatePassRows, size)
      return [size, openingTotal - outgoingTotal]
    }),
  )

  const outgoingClosing =
    sections.outgoing.length > 0
      ? sections.outgoing[sections.outgoing.length - 1]!.runningTotal
      : sections.incomingClosingBalance

  const filterSummary: string[] = []
  if (search.fromDate) filterSummary.push(`From: ${search.fromDate}`)
  if (search.toDate) filterSummary.push(`To: ${search.toDate}`)
  if (search.q) filterSummary.push(`Search: ${search.q}`)
  filterSummary.push(`Show location: ${showLocation ? 'Yes' : 'No'}`)

  return {
    farmer: {
      name: farmer.localName,
      accountNumber: farmer.accountNumber,
      phoneNumber: farmer.phoneNumber?.trim() || '—',
      address: farmer.address?.trim() || '—',
    },
    stats,
    filterSummary,
    showStockFilter,
    showMarka,
    sizeColumns,
    stockSummary,
    incomingLedger: sections.incoming.map((row) =>
      mapRow(row, sizeColumns, 'incoming', showLocation),
    ),
    outgoingLedger: sections.outgoing.map((row) =>
      mapRow(row, sizeColumns, 'outgoing', showLocation),
    ),
    incomingFooterSizes,
    outgoingFooterSizes,
    incomingClosingBalance: sections.incomingClosingBalance,
    outgoingClosingBalance: outgoingClosing,
    incomingFooterLabel: 'Total',
    outgoingFooterLabel: 'Closing Balance',
    generatedAt: formatGeneratedAt(new Date()),
  }
}
