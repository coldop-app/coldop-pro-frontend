import type { StorageToShedSummary } from '@/features/shed/types'
import type { ShedGatePassCardView } from '@/features/shed-daybook/types'

/** Map a storage→shed API row into the shed daybook card view model. */
export function mapStorageToShedToCardView(
  pass: StorageToShedSummary,
): ShedGatePassCardView {
  return {
    id: pass.id,
    gatePassNumber: pass.gatePassNumber,
    displayDate: pass.displayDate,
    entryDate: pass.entryDate,
    manualParchiNumber: pass.manualParchiNumber,
    status: pass.status,
    farmerName: pass.farmerName,
    accountNumber: pass.accountNumber,
    farmerPhone: pass.farmerPhone,
    farmerAddress: pass.farmerAddress,
    commodityLabel: pass.commodityLabel,
    varietyLabel: pass.varietyLabel,
    shedOptionLabel: pass.shedOptionLabel,
    stockFilterLabel: pass.stockFilterLabel,
    totalBags: pass.totalBags,
    lots: pass.lots.map((lot) => ({
      id: lot.id,
      sizeLabel: lot.sizeLabel,
      quantity: lot.initialQuantity,
      sourceBalanceAfter: lot.sourceBalanceAfter,
      lotNumber: lot.lotNumber,
    })),
    remarks: pass.remarks,
    createdByName: pass.createdByName,
    voidedAt: pass.voidedAt,
    voidedReason: pass.voidedReason,
  }
}
