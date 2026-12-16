import { DEFAULT_BAG_TYPE } from '@/lib/constants'
import type { IncomingGatePassDetails } from '@/features/incoming/types'
import {
  createDefaultIncomingQuantities,
  type IncomingQuantityRow,
} from '@/features/incoming/schemas/incoming-quantities-schema'
import type { IncomingWizardValues } from '@/features/incoming/wizard/schema'

/** Local midnight ISO for an `YYYY-MM-DD` entry date (matches the create date picker). */
function entryDateToIsoDatetime(entryDate: string): string {
  const [year, month, day] = entryDate.split('-').map(Number)
  if (!year || !month || !day) return new Date().toISOString()
  return new Date(year, month - 1, day).toISOString()
}

function lotToQuantityRow(
  lot: IncomingGatePassDetails['lots'][number],
  isExtra: boolean,
): IncomingQuantityRow {
  return {
    id: lot.id,
    size: lot.commoditySizeId,
    isExtra,
    qty: lot.initialQuantity,
    weight: lot.initialWeight ?? undefined,
    bagType: DEFAULT_BAG_TYPE,
    chamber: lot.chamberId ?? '',
    floor: lot.floorId ?? '',
    row: lot.row ?? '',
    lotNumber: lot.lotNumber ?? '',
    previousLocation: [],
  }
}

/**
 * Map a loaded gate pass into wizard values.
 * Starts from every bag-size row (like create), then fills existing lots onto matching rows.
 * Lot rows keep server ids so PATCH can update them in place.
 */
export function toEditIncomingWizardValues(
  details: IncomingGatePassDetails,
  bagSizeIds: string[] = [],
): IncomingWizardValues {
  const quantities = createDefaultIncomingQuantities(bagSizeIds)
  const defaultRowBySize = new Map(quantities.map((row) => [row.size, row]))
  const usedDefaultSizes = new Set<string>()

  for (const lot of details.lots) {
    const sizeId = lot.commoditySizeId
    if (defaultRowBySize.has(sizeId) && !usedDefaultSizes.has(sizeId)) {
      const index = quantities.findIndex((row) => row.size === sizeId && !row.isExtra)
      if (index >= 0) {
        quantities[index] = lotToQuantityRow(lot, false)
        usedDefaultSizes.add(sizeId)
        continue
      }
    }

    // Second+ lot of the same size, or a size no longer in the active bag-size list.
    quantities.push(lotToQuantityRow(lot, true))
  }

  const chargeIds = details.chargeLines.map((line) => line.chargeId)
  const recoverIds = details.chargeLines
    .filter((line) => line.recoveredFromFarmer)
    .map((line) => line.chargeId)
  const thekedarId = details.chargeLines[0]?.labourThekedarLedgerId ?? null

  return {
    gatePass: {
      manualParchiNumber: details.manualParchiNumber ?? '',
      farmerAccountId: details.farmerAccountId,
      commodity: details.commodityId,
      variety: details.varietyId ?? '',
      stockFilter: details.stockFilterOptionId ?? '',
      date: entryDateToIsoDatetime(details.entryDate),
      truckNumber: details.truckNumber ?? '',
      quantities,
      remarks: details.remarks ?? '',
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

/** Lot ids whose stock has moved — qty/size/weight edits are blocked. */
export function stockMovedLotIds(details: IncomingGatePassDetails): Set<string> {
  return new Set(
    details.lots
      .filter((lot) => lot.currentQuantity !== lot.initialQuantity)
      .map((lot) => lot.id),
  )
}
