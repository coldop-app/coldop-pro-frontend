import type { DaybookItem } from '@/features/daybook/types'
import type { FarmerBagSideStats, FarmerStats } from '@/features/people/types'

export type BuildFarmerStatsParams = {
  fromDate?: string
  toDate?: string
}

function emptySide(): FarmerBagSideStats {
  return { gatePasses: 0, bags: 0, internalBags: 0 }
}

function inDateRange(
  entryDate: string,
  fromDate?: string,
  toDate?: string,
): boolean {
  if (fromDate != null && entryDate < fromDate) return false
  if (toDate != null && entryDate > toDate) return false
  return true
}

function accumulateSide(
  side: FarmerBagSideStats,
  entry: DaybookItem,
): FarmerBagSideStats {
  return {
    gatePasses: side.gatePasses + 1,
    bags: side.bags + entry.totalBags,
    internalBags: side.internalBags + (entry.isStockTransfer ? entry.totalBags : 0),
  }
}

/** Posted IGP/OGP bag aggregates for a farmer (mirrors server `getFarmerStats`). */
export function buildFarmerStats(
  entries: DaybookItem[],
  params: BuildFarmerStatsParams = {},
): FarmerStats {
  let incoming = emptySide()
  let outgoing = emptySide()

  for (const entry of entries) {
    if (entry.status !== 'posted') continue
    if (!inDateRange(entry.entryDate, params.fromDate, params.toDate)) continue

    if (entry.kind === 'incoming') {
      incoming = accumulateSide(incoming, entry)
    } else {
      outgoing = accumulateSide(outgoing, entry)
    }
  }

  return { incoming, outgoing }
}
