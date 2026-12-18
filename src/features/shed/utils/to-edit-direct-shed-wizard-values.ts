import { DEFAULT_BAG_TYPE } from '@/lib/constants'
import {
  createDefaultDirectShedQuantities,
  type DirectShedQuantityRow,
} from '@/features/shed/schemas/direct-shed-form-schema'
import type { DirectEntryToShedDetails } from '@/features/shed/types'
import type { DirectShedWizardValues } from '@/features/shed/direct-wizard/schema'

/** Local midnight ISO for an `YYYY-MM-DD` entry date (matches the create date picker). */
function entryDateToIsoDatetime(entryDate: string): string {
  const [year, month, day] = entryDate.split('-').map(Number)
  if (!year || !month || !day) return new Date().toISOString()
  return new Date(year, month - 1, day).toISOString()
}

let nextEditQtyRowId = 0

function createQtyRowId(): string {
  nextEditQtyRowId += 1
  return `direct-shed-edit-qty-${nextEditQtyRowId}`
}

/**
 * Map stored lot total weight back to form weight-per-bag.
 * Returns undefined when weight is missing or qty is zero.
 */
function weightPerBagFromLot(
  quantity: number,
  totalWeight: number | null,
): number | undefined {
  if (totalWeight == null || quantity <= 0) return undefined
  const perBag = totalWeight / quantity
  return Math.round(perBag * 1000) / 1000
}

/**
 * Map a loaded direct-entry→shed pass into wizard values.
 * Lot `initialWeight` is total kg; form `weight` is kg per bag.
 */
export function toEditDirectShedWizardValues(
  details: DirectEntryToShedDetails,
  bagSizeIds: string[] = [],
): DirectShedWizardValues {
  const chargeIds = details.chargeLines.map((line) => line.chargeId)
  const recoverIds = details.chargeLines
    .filter((line) => line.recoveredFromFarmer)
    .map((line) => line.chargeId)
  const thekedarId = details.chargeLines[0]?.labourThekedarLedgerId ?? null

  const lotBySize = new Map(
    details.lots.map((lot) => [lot.commoditySizeId, lot] as const),
  )

  const quantities: DirectShedQuantityRow[] = []
  const defaultSizes = bagSizeIds.length > 0 ? bagSizeIds : []

  for (const sizeId of defaultSizes) {
    const lot = lotBySize.get(sizeId)
    if (lot) {
      quantities.push({
        id: createQtyRowId(),
        size: sizeId,
        isExtra: false,
        qty: lot.initialQuantity,
        weight: weightPerBagFromLot(lot.initialQuantity, lot.initialWeight),
        bagType: DEFAULT_BAG_TYPE,
      })
      lotBySize.delete(sizeId)
    } else {
      quantities.push({
        id: createQtyRowId(),
        size: sizeId,
        isExtra: false,
        qty: undefined,
        weight: undefined,
        bagType: DEFAULT_BAG_TYPE,
      })
    }
  }

  for (const lot of lotBySize.values()) {
    quantities.push({
      id: createQtyRowId(),
      size: lot.commoditySizeId,
      isExtra: true,
      qty: lot.initialQuantity,
      weight: weightPerBagFromLot(lot.initialQuantity, lot.initialWeight),
      bagType: DEFAULT_BAG_TYPE,
    })
  }

  if (quantities.length === 0) {
    quantities.push(...createDefaultDirectShedQuantities(bagSizeIds))
  }

  return {
    directShedDetails: {
      farmerAccountId: details.farmerAccountId,
      commodityId: details.commodityId,
      varietyId: details.varietyId,
      shedOptionId: details.shedOptionId,
      date: entryDateToIsoDatetime(details.entryDate),
      manualParchiNumber: details.manualParchiNumber ?? '',
      remarks: details.remarks ?? '',
      quantities,
    },
    charges: {
      selectedIds: chargeIds,
      labourThekedarLedgerId: thekedarId,
    },
    farmerBilling: {
      selectedIds: recoverIds,
    },
  }
}
