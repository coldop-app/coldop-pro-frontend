import { chargesFromChargeLines } from '@/features/incoming/wizard/charges-form'
import type { OutgoingGatePassDetails } from '@/features/outgoing/types'
import type { OutgoingWizardValues } from '@/features/outgoing/wizard/schema'
import { allocationKey } from '@/features/transfer-stock/utils/gate-pass-matrix-utils'
import type { OutgoingUiIncomingPass } from '@/features/outgoing/types'

/** Local midnight ISO for an `YYYY-MM-DD` entry date (matches the create date picker). */
function entryDateToIsoDatetime(entryDate: string): string {
  const [year, month, day] = entryDate.split('-').map(Number)
  if (!year || !month || !day) return new Date().toISOString()
  return new Date(year, month - 1, day).toISOString()
}

/** Qty to add back onto each source lot so the edit matrix matches restore-then-deduct. */
export function restoreQtyBySourceLotId(
  details: OutgoingGatePassDetails,
): Record<string, number> {
  const byLot: Record<string, number> = {}
  for (const lot of details.lots) {
    byLot[lot.sourceIncomingGatePassLotId] =
      (byLot[lot.sourceIncomingGatePassLotId] ?? 0) + lot.quantity
  }
  return byLot
}

/** Weight to add back onto each source lot so kg charge previews match restore-then-deduct. */
export function restoreWeightBySourceLotId(
  details: OutgoingGatePassDetails,
): Record<string, number> {
  const byLot: Record<string, number> = {}
  for (const lot of details.lots) {
    if (lot.weight == null) continue
    byLot[lot.sourceIncomingGatePassLotId] =
      (byLot[lot.sourceIncomingGatePassLotId] ?? 0) + lot.weight
  }
  return byLot
}

/**
 * Map a loaded outgoing gate pass into wizard values.
 * Allocations are filled once visible passes (with restored stock) are available —
 * call `allocationsFromOutgoingDetails` after passes load.
 */
export function toEditOutgoingWizardValues(
  details: OutgoingGatePassDetails,
): OutgoingWizardValues {
  const { charges, recoverIds } = chargesFromChargeLines(details.chargeLines)

  return {
    outgoingDetails: {
      farmerAccountId: details.farmerAccountId,
      commodityId: details.commodityId,
      stockFilterOptionId: details.stockFilterOptionId ?? '',
      date: entryDateToIsoDatetime(details.entryDate),
      manualParchiNumber: details.manualParchiNumber ?? '',
      truckNumber: details.truckNumber ?? '',
      fromLocation: details.fromLocation,
      toLocation: details.toLocation,
      remarks: details.remarks ?? '',
      allocations: {},
    },
    charges,
    farmerBilling: {
      selectedIds: recoverIds,
    },
  }
}

/**
 * Prefill matrix allocations from existing OGP lots against visible (restored) passes.
 * `bagIndex` matches the lot order in `OutgoingUiIncomingPass.lots`.
 */
export function allocationsFromOutgoingDetails(
  details: OutgoingGatePassDetails,
  passes: OutgoingUiIncomingPass[],
): Record<string, number> {
  const qtyBySource = restoreQtyBySourceLotId(details)
  const allocations: Record<string, number> = {}

  for (const pass of passes) {
    pass.lots.forEach((lot, bagIndex) => {
      const quantity = qtyBySource[lot.id]
      if (!quantity || quantity <= 0) return
      const size = lot.sizeLabel.trim()
      if (!size) return
      allocations[allocationKey(pass.id, size, bagIndex)] = quantity
    })
  }

  return allocations
}
