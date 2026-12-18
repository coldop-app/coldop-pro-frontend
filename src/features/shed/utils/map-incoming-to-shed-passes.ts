import type { ComboboxOption } from '@/components/searchable-option-combobox'
import type { IncomingGatePassSummary } from '@/features/incoming/types'
import type {
  ShedFormValues,
  ShedUiAllocation,
  ShedUiIncomingPass,
} from '@/features/shed/types'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import {
  allocationKey,
  parseAllocationKey,
} from '@/features/transfer-stock/utils/gate-pass-matrix-utils'

export type ShedPassFilter = {
  farmerAccountId: string
  commodityId: string
  stockFilterOptionId?: string
}

function mapPassToShedUi(pass: IncomingGatePassSummary): ShedUiIncomingPass | null {
  const lots = pass.lots
    .map((lot) => {
      const currentQuantity = lot.currentQuantity ?? 0
      const initialQuantity = lot.initialQuantity ?? currentQuantity
      return {
        id: lot.id,
        sizeId: lot.commoditySizeId,
        sizeLabel: lot.sizeLabel,
        currentQuantity,
        initialQuantity,
        currentWeight: lot.currentWeight,
        initialWeight: lot.initialWeight,
        chamberId: lot.chamberId,
        floorId: lot.floorId,
        row: lot.row,
        locationLabel: lot.locationLabel,
      }
    })
    // Keep depleted slots (current 0) so the matrix can show muted/dashed styling.
    .filter((lot) => lot.initialQuantity > 0)

  if (lots.length === 0) return null
  // Hide passes with no remaining stock at all.
  if (!lots.some((lot) => lot.currentQuantity > 0)) return null

  return {
    id: pass.id,
    gatePassNo: pass.gatePassNumber,
    date: pass.entryDate,
    varietyId: pass.varietyId,
    varietyLabel: pass.varietyLabel?.trim() || '—',
    stockFilterOptionId: pass.stockFilterOptionId,
    stockFilterLabel: pass.stockFilterLabel,
    manualParchiNumber: pass.manualParchiNumber,
    lots,
  }
}

/** Posted stock only — skip voided (and any drafts the list might include). */
export function isShedEligibleIncomingPass(pass: IncomingGatePassSummary): boolean {
  return pass.status === 'posted'
}

/**
 * Add back bags already taken by the storage→shed pass being edited so the
 * matrix available qty matches backend restore-then-deduct.
 */
export function restoreShedEditStockOnIncoming(
  passes: IncomingGatePassSummary[],
  restoreByLotId: Record<string, number>,
): IncomingGatePassSummary[] {
  if (Object.keys(restoreByLotId).length === 0) return passes
  return passes.map((pass) => ({
    ...pass,
    lots: pass.lots.map((lot) => {
      const add = restoreByLotId[lot.id] ?? 0
      if (!add) return lot
      return {
        ...lot,
        currentQuantity: (lot.currentQuantity ?? 0) + add,
      }
    }),
  }))
}

/**
 * Map farmer-scoped incoming passes into shed UI rows.
 * Includes zero-current lots (muted slots); drops fully empty passes.
 * Optionally filters by commodity / stock filter.
 */
export function filterIncomingPassesForShed(
  passes: IncomingGatePassSummary[],
  filter: ShedPassFilter,
): ShedUiIncomingPass[] {
  if (!filter.farmerAccountId || !filter.commodityId) return []

  const stockFilterId = filter.stockFilterOptionId?.trim() ?? ''

  return passes
    .filter((pass) => {
      if (!isShedEligibleIncomingPass(pass)) return false
      if (pass.farmerAccountId !== filter.farmerAccountId) return false
      if (pass.commodityId !== filter.commodityId) return false
      if (stockFilterId && (pass.stockFilterOptionId ?? '') !== stockFilterId) return false
      return true
    })
    .map(mapPassToShedUi)
    .filter((pass): pass is ShedUiIncomingPass => pass != null)
}

/** Unique commodity options present on the farmer's incoming passes. */
export function inferCommodityOptionsFromPasses(
  passes: IncomingGatePassSummary[],
): ComboboxOption[] {
  const byId = new Map<string, ComboboxOption>()
  for (const pass of passes) {
    if (!isShedEligibleIncomingPass(pass)) continue
    if (!pass.commodityId || byId.has(pass.commodityId)) continue
    byId.set(pass.commodityId, {
      id: pass.commodityId,
      label: pass.commodityLabel?.trim() || pass.commodityId,
    })
  }
  return [...byId.values()]
}

/** Unique stock-filter options present on the farmer's incoming passes. */
export function inferStockFilterOptionsFromPasses(
  passes: IncomingGatePassSummary[],
): ComboboxOption[] {
  const byId = new Map<string, ComboboxOption>()
  for (const pass of passes) {
    if (!isShedEligibleIncomingPass(pass)) continue
    if (!pass.stockFilterOptionId || byId.has(pass.stockFilterOptionId)) continue
    byId.set(pass.stockFilterOptionId, {
      id: pass.stockFilterOptionId,
      label: pass.stockFilterLabel?.trim() || pass.stockFilterOptionId,
    })
  }
  return [...byId.values()]
}

export function availableByLotIdFromPasses(passes: ShedUiIncomingPass[]): Record<string, number> {
  const map: Record<string, number> = {}
  for (const pass of passes) {
    for (const lot of pass.lots) {
      map[lot.id] = lot.currentQuantity
    }
  }
  return map
}

export function varietyByLotIdFromPasses(passes: ShedUiIncomingPass[]): Record<string, string> {
  const map: Record<string, string> = {}
  for (const pass of passes) {
    const variety = pass.varietyLabel?.trim() || '—'
    for (const lot of pass.lots) {
      map[lot.id] = variety
    }
  }
  return map
}

/**
 * Backend locationLabel is `"chamberName / floorName / row"` (or `"—"`).
 * Never fall back to chamber/floor UUIDs for display.
 */
function parseLocationPartsFromLot(lot: {
  locationLabel: string
  row: string | null
}): { chamber: string; floor: string; row: string } {
  const label = lot.locationLabel?.trim() ?? ''
  if (!label || label === '—') {
    return { chamber: '', floor: '', row: lot.row?.trim() ?? '' }
  }

  const parts = label.split('/').map((part) => part.trim())
  return {
    chamber: parts[0] && parts[0] !== '—' ? parts[0] : '',
    floor: parts[1] && parts[1] !== '—' ? parts[1] : '',
    row: (parts[2] && parts[2] !== '—' ? parts[2] : '') || lot.row?.trim() || '',
  }
}

/** Map shed UI passes into the transfer matrix `StorageGatePass` shape (with lotId on slots). */
export function shedPassesToStorageGatePasses(
  passes: ShedUiIncomingPass[],
  farmerStorageLinkId: string,
): StorageGatePass[] {
  return passes
    .map((pass) => {
      const bagSizes = pass.lots.map((lot) => {
        const location = parseLocationPartsFromLot(lot)
        return {
          size: lot.sizeLabel,
          currentQuantity: lot.currentQuantity,
          initialQuantity: lot.initialQuantity,
          bagType: '',
          chamber: location.chamber,
          floor: location.floor,
          row: location.row,
          lotId: lot.id,
        }
      })

      return {
        _id: pass.id,
        farmerStorageLinkId,
        accountNumber: 0,
        gatePassNo: pass.gatePassNo,
        manualParchiNumber: pass.manualParchiNumber ?? null,
        date: pass.date,
        variety: pass.varietyLabel,
        storageCategory: '',
        bagSizes,
        remarks: '',
        stockFilter: pass.stockFilterLabel ?? undefined,
      } satisfies StorageGatePass
    })
    .filter((pass) => pass.bagSizes.some((bag) => bag.currentQuantity > 0))
}

/** Convert lot-id allocations → matrix keys (`passId␟size␟bagIndex`) for TransferGatePassesSection. */
export function lotAllocationsToMatrixKeys(
  lotAllocations: Record<string, number>,
  storagePasses: StorageGatePass[],
): Record<string, number> {
  const next: Record<string, number> = {}
  for (const pass of storagePasses) {
    pass.bagSizes.forEach((bag, bagIndex) => {
      const lotId = bag.lotId
      if (!lotId) return
      const quantity = lotAllocations[lotId] ?? 0
      if (quantity <= 0) return
      const size = bag.size?.trim()
      if (!size) return
      next[allocationKey(pass._id, size, bagIndex)] = quantity
    })
  }
  return next
}

/** Convert matrix keys → lot-id allocations for the shed form store. */
export function matrixKeysToLotAllocations(
  matrixAllocations: Record<string, number>,
  storagePasses: StorageGatePass[],
): Record<string, number> {
  const passById = new Map(storagePasses.map((pass) => [pass._id, pass]))
  const next: Record<string, number> = {}

  for (const [key, quantity] of Object.entries(matrixAllocations)) {
    if (quantity <= 0) continue
    const parsed = parseAllocationKey(key)
    if (!parsed) continue
    const pass = passById.get(parsed.passId)
    if (!pass) continue
    const slot = pass.bagSizes[parsed.bagIndex]
    if (!slot?.lotId) continue
    if (slot.size.trim() !== parsed.sizeName.trim()) continue
    next[slot.lotId] = (next[slot.lotId] ?? 0) + quantity
  }

  return next
}

/** Resolve lot-id allocations against shed UI passes. */
export function getSelectedShedAllocations(
  values: Pick<ShedFormValues, 'allocations'>,
  passes: ShedUiIncomingPass[],
): ShedUiAllocation[] {
  const lotById = new Map<string, { pass: ShedUiIncomingPass; lot: ShedUiIncomingPass['lots'][number] }>()
  for (const pass of passes) {
    for (const lot of pass.lots) {
      lotById.set(lot.id, { pass, lot })
    }
  }

  const selected: ShedUiAllocation[] = []
  for (const [lotId, quantity] of Object.entries(values.allocations)) {
    if (quantity <= 0) continue
    const found = lotById.get(lotId)
    if (!found) continue
    selected.push({ key: lotId, pass: found.pass, lot: found.lot, quantity })
  }
  return selected
}

export function formatShedPassDate(value: string) {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : `${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
