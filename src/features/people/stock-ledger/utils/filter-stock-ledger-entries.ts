import type { DaybookItem } from '@/features/daybook/types'
import type { StockLedgerSearch } from '@/features/people/stock-ledger/search'
import {
  getGatePassMarka,
  getGatePassVariety,
} from '@/features/people/stock-ledger/utils/gate-pass-table-helpers'

function matchesSearch(entry: DaybookItem, q: string): boolean {
  const needle = q.toLowerCase()
  if (String(entry.gatePassNumber).includes(q)) return true
  if ((entry.manualParchiNumber ?? '').toLowerCase().includes(needle)) return true
  if ((entry.remarks ?? '').toLowerCase().includes(needle)) return true
  if (getGatePassVariety(entry).toLowerCase().includes(needle)) return true
  if (getGatePassMarka(entry).toLowerCase().includes(needle)) return true
  if ((entry.stockFilterLabel ?? '').toLowerCase().includes(needle)) return true
  return false
}

/** Date + free-text filter for stock ledger (posted filter applied in row builder). */
export function filterStockLedgerEntries(
  entries: DaybookItem[],
  search: StockLedgerSearch,
): DaybookItem[] {
  let result = entries

  if (search.fromDate) {
    result = result.filter((entry) => entry.entryDate >= search.fromDate!)
  }
  if (search.toDate) {
    result = result.filter((entry) => entry.entryDate <= search.toDate!)
  }
  if (search.q && search.q.trim().length > 0) {
    const q = search.q.trim()
    result = result.filter((entry) => matchesSearch(entry, q))
  }

  return result
}
