import type { LotTotals } from '@/features/incoming/wizard/charge-amount'
import type { ShedUiIncomingPass } from '@/features/shed/types'

/** Bag + proportional weight totals from lot-id allocations. */
export function totalsFromLotAllocations(
  allocations: Record<string, number>,
  visiblePasses: ShedUiIncomingPass[],
): LotTotals {
  const lotById = new Map(
    visiblePasses.flatMap((pass) => pass.lots.map((lot) => [lot.id, lot] as const)),
  )

  let bags = 0
  let weight = 0

  for (const [lotId, quantity] of Object.entries(allocations)) {
    if (quantity <= 0) continue
    bags += quantity
    const lot = lotById.get(lotId)
    if (!lot) continue
    if (lot.currentWeight == null || lot.currentQuantity <= 0) continue
    weight += (lot.currentWeight * quantity) / lot.currentQuantity
  }

  return { bags, weight }
}
