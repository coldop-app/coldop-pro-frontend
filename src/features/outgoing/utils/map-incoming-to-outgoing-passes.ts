import type { ComboboxOption } from '@/components/searchable-option-combobox'
import type { IncomingGatePassSummary } from '@/features/incoming/types'
import type {
  OutgoingFormValues,
  OutgoingUiAllocation,
  OutgoingUiIncomingPass,
} from '@/features/outgoing/types'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { parseAllocationKey } from '@/features/transfer-stock/utils/gate-pass-matrix-utils'

export type OutgoingPassFilter = {
  farmerAccountId: string
  commodityId: string
  stockFilterOptionId?: string
}

function mapPassToOutgoingUi(pass: IncomingGatePassSummary): OutgoingUiIncomingPass | null {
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
    varietyLabel: pass.varietyLabel?.trim() || '—',
    stockFilterOptionId: pass.stockFilterOptionId,
    stockFilterLabel: pass.stockFilterLabel,
    manualParchiNumber: pass.manualParchiNumber,
    lots,
  }
}

/** Incoming passes with stock can go out unless voided. */
export function isOutgoingEligibleIncomingPass(pass: IncomingGatePassSummary): boolean {
  return pass.status !== 'voided'
}

/**
 * Add back bags already taken by the outgoing pass being edited so the matrix
 * available qty matches backend restore-then-deduct.
 */
export function restoreOutgoingEditStockOnIncoming(
  passes: IncomingGatePassSummary[],
  restoreByLotId: Record<string, number>,
  restoreWeightByLotId: Record<string, number> = {},
): IncomingGatePassSummary[] {
  if (Object.keys(restoreByLotId).length === 0 && Object.keys(restoreWeightByLotId).length === 0) {
    return passes
  }
  return passes.map((pass) => ({
    ...pass,
    lots: pass.lots.map((lot) => {
      const add = restoreByLotId[lot.id] ?? 0
      const addWeight = restoreWeightByLotId[lot.id]
      if (!add && addWeight == null) return lot
      return {
        ...lot,
        currentQuantity: (lot.currentQuantity ?? 0) + add,
        currentWeight:
          addWeight == null
            ? lot.currentWeight
            : Number(((lot.currentWeight ?? 0) + addWeight).toFixed(3)),
      }
    }),
  }))
}

/**
 * Map farmer-scoped incoming passes into outgoing UI rows.
 * Includes zero-current lots (muted slots); drops fully empty passes.
 * Optionally filters by commodity / stock filter.
 */
export function filterIncomingPassesForOutgoing(
  passes: IncomingGatePassSummary[],
  filter: OutgoingPassFilter,
): OutgoingUiIncomingPass[] {
  if (!filter.farmerAccountId || !filter.commodityId) return []

  const stockFilterId = filter.stockFilterOptionId?.trim() ?? ''

  return passes
    .filter((pass) => {
      if (!isOutgoingEligibleIncomingPass(pass)) return false
      if (pass.farmerAccountId !== filter.farmerAccountId) return false
      if (pass.commodityId !== filter.commodityId) return false
      if (stockFilterId && (pass.stockFilterOptionId ?? '') !== stockFilterId) return false
      return true
    })
    .map(mapPassToOutgoingUi)
    .filter((pass): pass is OutgoingUiIncomingPass => pass != null)
}

/** Unique commodity options present on the farmer's incoming passes. */
export function inferCommodityOptionsFromPasses(
  passes: IncomingGatePassSummary[],
): ComboboxOption[] {
  const byId = new Map<string, ComboboxOption>()
  for (const pass of passes) {
    if (!isOutgoingEligibleIncomingPass(pass)) continue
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
    if (!isOutgoingEligibleIncomingPass(pass)) continue
    if (!pass.stockFilterOptionId || byId.has(pass.stockFilterOptionId)) continue
    byId.set(pass.stockFilterOptionId, {
      id: pass.stockFilterOptionId,
      label: pass.stockFilterLabel?.trim() || pass.stockFilterOptionId,
    })
  }
  return [...byId.values()]
}

/**
 * Backend locationLabel is `"chamberName / floorName / row"` (or `"—"`).
 * Never fall back to chamber/floor UUIDs for display.
 */
function parseLocationPartsFromLot(lot: { locationLabel: string; row: string | null }): {
  chamber: string
  floor: string
  row: string
} {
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

/** Map outgoing UI passes into the transfer matrix `StorageGatePass` shape. */
export function outgoingPassesToStorageGatePasses(
  passes: OutgoingUiIncomingPass[],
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

/**
 * Resolve matrix allocation keys (`passId␟size␟bagIndex`) against outgoing UI passes.
 * `bagIndex` matches the lot order produced by `outgoingPassesToStorageGatePasses`.
 */
export function getSelectedOutgoingAllocations(
  values: Pick<OutgoingFormValues, 'allocations'>,
  passes: OutgoingUiIncomingPass[],
): OutgoingUiAllocation[] {
  const passById = new Map(passes.map((pass) => [pass.id, pass]))
  const selected: OutgoingUiAllocation[] = []

  for (const [key, quantity] of Object.entries(values.allocations)) {
    if (quantity <= 0) continue
    const parsed = parseAllocationKey(key)
    if (!parsed) continue
    const pass = passById.get(parsed.passId)
    if (!pass) continue
    const lot = pass.lots[parsed.bagIndex]
    if (!lot) continue
    if (lot.sizeLabel.trim() !== parsed.sizeName.trim()) continue
    selected.push({ key, pass, lot, quantity })
  }

  return selected
}

export function formatOutgoingPassDate(value: string) {
  if (!value) return '—'
  const date = new Date(value.includes('T') ? value : `${value.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}
