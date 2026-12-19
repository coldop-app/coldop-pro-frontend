import type { ChargeRateUnit } from '@/features/settings/types'
import type { RateUnit } from '@/features/people/types'

export type LotTotals = {
  bags: number
  weight: number
}

export function lotTotalsFromQuantities(
  quantities: readonly { qty?: number | null; weight?: number | null }[],
): LotTotals {
  let bags = 0
  let weight = 0
  for (const row of quantities) {
    const qty = row.qty ?? 0
    if (qty <= 0) continue
    bags += qty
    weight += row.weight ?? 0
  }
  return { bags, weight }
}

function roundMoney(value: number): number {
  return Number(value.toFixed(2))
}

export function chargeAmount(
  rate: number,
  rateUnit: ChargeRateUnit,
  totals: LotTotals,
): { quantity: number; amount: number } {
  if (rateUnit === 'flat') {
    return { quantity: 1, amount: roundMoney(rate) }
  }
  if (rateUnit === 'bag') {
    return { quantity: totals.bags, amount: roundMoney(rate * totals.bags) }
  }
  return { quantity: totals.weight, amount: roundMoney(rate * totals.weight) }
}

export function billingQuantity(rateUnit: RateUnit, totals: LotTotals): number {
  if (rateUnit === 'bag') return totals.bags
  if (rateUnit === 'quintal') return Math.max(0, Math.round(totals.weight / 100))
  return Math.max(0, Math.round(totals.weight))
}

export function billingAmount(rate: number, rateUnit: RateUnit, totals: LotTotals): number {
  return roundMoney(rate * billingQuantity(rateUnit, totals))
}

export function chargeRateUnitLabel(rateUnit: ChargeRateUnit): string {
  if (rateUnit === 'bag') return 'per bag'
  if (rateUnit === 'kg') return 'per kg'
  return 'flat'
}
