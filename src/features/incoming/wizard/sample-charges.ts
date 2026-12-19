export type SelectableCharge = {
  id: string
  label: string
  description?: string
  rate: number
  unit: string
  category: string
  /** Computed amount for this gate pass when available. */
  amount?: number
  /** Per-charge labour thekedar, shown on review rows. */
  thekedarName?: string | null
}

export function resolveSelectableCharges(
  catalog: readonly SelectableCharge[],
  selectedIds: readonly string[],
): SelectableCharge[] {
  const byId = new Map(catalog.map((item) => [item.id, item]))
  return selectedIds
    .map((id) => byId.get(id))
    .filter((item): item is SelectableCharge => item !== undefined)
}

export function sumSelectableChargeRates(items: readonly SelectableCharge[]): number {
  return items.reduce((sum, item) => sum + (item.amount ?? item.rate), 0)
}
