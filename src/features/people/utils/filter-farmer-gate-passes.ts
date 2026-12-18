import type { DaybookItem, DaybookSearchBy, DaybookSort } from '@/features/daybook/types'
import type { FarmerProfileSearch } from '@/features/people/search'

function matchesSearch(
  entry: DaybookItem,
  q: string,
  searchBy: DaybookSearchBy,
): boolean {
  const needle = q.toLowerCase()

  switch (searchBy) {
    case 'gatePassNumber':
      return String(entry.gatePassNumber).includes(q)
    case 'manualParchiNumber':
      return (entry.manualParchiNumber ?? '').toLowerCase().includes(needle)
    case 'remarks':
      return (entry.remarks ?? '').toLowerCase().includes(needle)
    case 'marka': {
      if (entry.kind !== 'incoming') return false
      return entry.lots.some((lot) =>
        (lot.lotNumber ?? '').toLowerCase().includes(needle),
      )
    }
    default:
      return false
  }
}

function compareEntries(
  a: DaybookItem,
  b: DaybookItem,
  sort: DaybookSort,
): number {
  const dateCmp = a.entryDate.localeCompare(b.entryDate)
  if (dateCmp !== 0) return sort === 'latest' ? -dateCmp : dateCmp

  const numberCmp = a.gatePassNumber - b.gatePassNumber
  if (numberCmp !== 0) return sort === 'latest' ? -numberCmp : numberCmp

  const kindCmp = a.kind.localeCompare(b.kind)
  if (kindCmp !== 0) return sort === 'latest' ? -kindCmp : kindCmp

  return sort === 'latest' ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id)
}

/** Client-side filter/sort of a farmer's full gate-pass list. */
export function filterFarmerGatePasses(
  entries: DaybookItem[],
  search: FarmerProfileSearch,
  appliedQ?: string,
): DaybookItem[] {
  let result = entries

  if (search.type !== 'all') {
    result = result.filter((entry) => entry.kind === search.type)
  }

  if (search.fromDate) {
    result = result.filter((entry) => entry.entryDate >= search.fromDate!)
  }
  if (search.toDate) {
    result = result.filter((entry) => entry.entryDate <= search.toDate!)
  }

  if (appliedQ) {
    result = result.filter((entry) =>
      matchesSearch(entry, appliedQ, search.searchBy),
    )
  }

  return [...result].sort((a, b) => compareEntries(a, b, search.sort))
}
