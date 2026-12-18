import type { StorageToShedDetails } from '@/features/shed/types'
import type { ShedWizardValues } from '@/features/shed/wizard/schema'

/** Local midnight ISO for an `YYYY-MM-DD` entry date (matches the create date picker). */
function entryDateToIsoDatetime(entryDate: string): string {
  const [year, month, day] = entryDate.split('-').map(Number)
  if (!year || !month || !day) return new Date().toISOString()
  return new Date(year, month - 1, day).toISOString()
}

/** Qty to add back onto each source lot so the edit matrix matches restore-then-deduct. */
export function restoreQtyBySourceLotId(
  details: StorageToShedDetails,
): Record<string, number> {
  const byLot: Record<string, number> = {}
  for (const lot of details.lots) {
    byLot[lot.sourceIncomingGatePassLotId] =
      (byLot[lot.sourceIncomingGatePassLotId] ?? 0) + lot.initialQuantity
  }
  return byLot
}

/**
 * Map a loaded storage→shed pass into wizard values.
 * Allocations are keyed by source incoming lot id (same as create).
 */
export function toEditShedWizardValues(details: StorageToShedDetails): ShedWizardValues {
  const chargeIds = details.chargeLines.map((line) => line.chargeId)
  const recoverIds = details.chargeLines
    .filter((line) => line.recoveredFromFarmer)
    .map((line) => line.chargeId)
  const thekedarId = details.chargeLines[0]?.labourThekedarLedgerId ?? null

  return {
    shedDetails: {
      farmerAccountId: details.farmerAccountId,
      commodityId: details.commodityId,
      stockFilterOptionId: details.stockFilterOptionId ?? '',
      shedOptionId: details.shedOptionId,
      date: entryDateToIsoDatetime(details.entryDate),
      manualParchiNumber: details.manualParchiNumber ?? '',
      remarks: details.remarks ?? '',
      allocations: restoreQtyBySourceLotId(details),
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
