import type { LotTotals } from '@/features/incoming/wizard/charge-amount'

/** Bag totals for charge previews, summed from matrix allocations (weight is not tracked). */
export function totalsFromAllocations(allocations: Record<string, number>): LotTotals {
  let bags = 0
  for (const quantity of Object.values(allocations)) {
    if (quantity > 0) bags += quantity
  }
  return { bags, weight: 0 }
}
