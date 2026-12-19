import type { LotTotals } from '@/features/incoming/wizard/charge-amount'
import type { OutgoingUiIncomingPass } from '@/features/outgoing/types'
import { getSelectedOutgoingAllocations } from '@/features/outgoing/utils/map-incoming-to-outgoing-passes'

/** Bag + proportional weight totals from matrix allocations. Zero quantities are excluded. */
export function totalsFromAllocations(
  allocations: Record<string, number>,
  passes: OutgoingUiIncomingPass[],
): LotTotals {
  let bags = 0
  let weight = 0

  for (const allocation of getSelectedOutgoingAllocations({ allocations }, passes)) {
    bags += allocation.quantity
    const lot = allocation.lot
    if (lot.currentWeight == null || lot.currentQuantity <= 0) continue
    weight += (lot.currentWeight * allocation.quantity) / lot.currentQuantity
  }

  return { bags, weight }
}
