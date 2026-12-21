import type { ComboboxOption } from '@/components/searchable-option-combobox'
import type {
  ShedDaybookDirectEntryToShedItem,
  ShedDaybookStorageToShedItem,
} from '@/features/shed-daybook/types'
import type { DirectEntryToShedSummary, StorageToShedSummary } from '@/features/shed/types'
import type { ShedGradingSourceKind } from '@/features/shed/types'

export type GradingSourceSizeLot = {
  commoditySizeId: string
  sizeLabel: string
  quantity: number
  weightKg: number | null
}

export type GradingSourcePass = {
  kind: Exclude<ShedGradingSourceKind, 'receiving_gate_pass'>
  id: string
  gatePassNumber: number
  manualParchiNumber: string | null
  entryDate: string
  displayDate: string
  farmerAccountId: string
  commodityId: string
  commodityLabel: string
  shedOptionId: string
  varietyId: string | null
  varietyLabel: string | null
  remainingBags: number
  remainingWeightKg: number | null
  /** Remaining lots grouped by size (qty > 0 only). */
  sizeLots: GradingSourceSizeLot[]
}

function remainingLotsBySize(
  lots: Array<{
    commoditySizeId: string
    sizeLabel: string
    currentQuantity: number | null
    currentWeight: number | null
  }>,
): {
  bags: number
  weightKg: number | null
  sizeLots: GradingSourceSizeLot[]
} {
  const bySize = new Map<
    string,
    { sizeLabel: string; quantity: number; weightKg: number; hasWeight: boolean }
  >()

  for (const lot of lots) {
    const qty = lot.currentQuantity ?? 0
    if (qty <= 0) continue
    const existing = bySize.get(lot.commoditySizeId)
    if (existing) {
      existing.quantity += qty
      if (lot.currentWeight != null) {
        existing.hasWeight = true
        existing.weightKg += lot.currentWeight
      }
    } else {
      bySize.set(lot.commoditySizeId, {
        sizeLabel: lot.sizeLabel,
        quantity: qty,
        weightKg: lot.currentWeight ?? 0,
        hasWeight: lot.currentWeight != null,
      })
    }
  }

  const sizeLots: GradingSourceSizeLot[] = [...bySize.entries()]
    .map(([commoditySizeId, row]) => ({
      commoditySizeId,
      sizeLabel: row.sizeLabel,
      quantity: row.quantity,
      weightKg: row.hasWeight ? row.weightKg : null,
    }))
    .sort((a, b) => a.sizeLabel.localeCompare(b.sizeLabel))

  let bags = 0
  let weight = 0
  let hasWeight = false
  for (const row of sizeLots) {
    bags += row.quantity
    if (row.weightKg != null) {
      hasWeight = true
      weight += row.weightKg
    }
  }

  return { bags, weightKg: hasWeight ? weight : null, sizeLots }
}

export function toGradingSourceFromStorageToShed(
  pass: StorageToShedSummary,
): GradingSourcePass {
  const remaining = remainingLotsBySize(pass.lots)
  return {
    kind: 'storage_to_shed',
    id: pass.id,
    gatePassNumber: pass.gatePassNumber,
    manualParchiNumber: pass.manualParchiNumber,
    entryDate: pass.entryDate,
    displayDate: pass.displayDate,
    farmerAccountId: pass.farmerAccountId,
    commodityId: pass.commodityId,
    commodityLabel: pass.commodityLabel,
    shedOptionId: pass.shedOptionId,
    varietyId: pass.varietyId,
    varietyLabel: pass.varietyLabel,
    remainingBags: remaining.bags,
    remainingWeightKg: remaining.weightKg,
    sizeLots: remaining.sizeLots,
  }
}

export function toGradingSourceFromDirectEntry(
  pass: DirectEntryToShedSummary,
): GradingSourcePass {
  const remaining = remainingLotsBySize(pass.lots)
  return {
    kind: 'direct_entry_to_shed',
    id: pass.id,
    gatePassNumber: pass.gatePassNumber,
    manualParchiNumber: pass.manualParchiNumber,
    entryDate: pass.entryDate,
    displayDate: pass.displayDate,
    farmerAccountId: pass.farmerAccountId,
    commodityId: pass.commodityId,
    commodityLabel: pass.commodityLabel,
    shedOptionId: pass.shedOptionId,
    varietyId: pass.varietyId,
    varietyLabel: pass.varietyLabel,
    remainingBags: remaining.bags,
    remainingWeightKg: remaining.weightKg,
    sizeLots: remaining.sizeLots,
  }
}

export function mapGradingSourcePasses(
  items: ReadonlyArray<ShedDaybookStorageToShedItem | ShedDaybookDirectEntryToShedItem>,
): GradingSourcePass[] {
  return items.flatMap((item) => {
    if (item.kind === 'storage-to-shed') {
      return [toGradingSourceFromStorageToShed(item)]
    }
    if (item.kind === 'direct-entry-to-shed') {
      return [toGradingSourceFromDirectEntry(item)]
    }
    return []
  })
}

function remainingPasses(passes: readonly GradingSourcePass[]): GradingSourcePass[] {
  return passes.filter((pass) => pass.remainingBags > 0)
}

function optionLabel(preferred: string | null | undefined, fallback: string): string {
  const trimmed = preferred?.trim()
  return trimmed || fallback
}

/** Unique commodities present on remaining shed source passes. */
export function inferCommodityOptionsFromGradingPasses(
  passes: readonly GradingSourcePass[],
  commodities: ReadonlyArray<{ id: string; name?: string | null }> = [],
): ComboboxOption[] {
  const nameById = new Map(commodities.map((commodity) => [commodity.id, commodity.name]))
  const byId = new Map<string, ComboboxOption>()
  for (const pass of remainingPasses(passes)) {
    if (!pass.commodityId || byId.has(pass.commodityId)) continue
    byId.set(pass.commodityId, {
      id: pass.commodityId,
      label: optionLabel(nameById.get(pass.commodityId) ?? pass.commodityLabel, pass.commodityId),
    })
  }
  return [...byId.values()]
}

/** Unique varieties present on remaining shed source passes for a commodity. */
export function inferVarietyOptionsFromGradingPasses(
  passes: readonly GradingSourcePass[],
  commodityId: string,
): ComboboxOption[] {
  if (!commodityId) return []
  const byId = new Map<string, ComboboxOption>()
  for (const pass of remainingPasses(passes)) {
    if (pass.commodityId !== commodityId) continue
    if (!pass.varietyId || byId.has(pass.varietyId)) continue
    byId.set(pass.varietyId, {
      id: pass.varietyId,
      label: optionLabel(pass.varietyLabel, pass.varietyId),
    })
  }
  return [...byId.values()]
}

export function sourcePassKey(pass: Pick<GradingSourcePass, 'kind' | 'id'>) {
  return `${pass.kind}:${pass.id}`
}

/** Merge size lots across selected passes (same variety scope). */
export function aggregateGradingSourceSizeLots(
  passes: readonly GradingSourcePass[],
): GradingSourceSizeLot[] {
  const bySize = new Map<
    string,
    { sizeLabel: string; quantity: number; weightKg: number; hasWeight: boolean }
  >()
  for (const pass of passes) {
    for (const lot of pass.sizeLots) {
      const existing = bySize.get(lot.commoditySizeId)
      if (existing) {
        existing.quantity += lot.quantity
        if (lot.weightKg != null) {
          existing.hasWeight = true
          existing.weightKg += lot.weightKg
        }
      } else {
        bySize.set(lot.commoditySizeId, {
          sizeLabel: lot.sizeLabel,
          quantity: lot.quantity,
          weightKg: lot.weightKg ?? 0,
          hasWeight: lot.weightKg != null,
        })
      }
    }
  }
  return [...bySize.entries()]
    .map(([commoditySizeId, row]) => ({
      commoditySizeId,
      sizeLabel: row.sizeLabel,
      quantity: row.quantity,
      weightKg: row.hasWeight ? row.weightKg : null,
    }))
    .sort((a, b) => a.sizeLabel.localeCompare(b.sizeLabel))
}
