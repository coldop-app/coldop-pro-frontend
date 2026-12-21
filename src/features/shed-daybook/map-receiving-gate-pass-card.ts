import type { DirectEntryToShedSummary } from '@/features/shed/types'
import type { ShedGatePassCardView } from '@/features/shed-daybook/types'

/** Map a receiving gate pass API row into the shed daybook card view model. */
export function mapReceivingGatePassToCardView(
  pass: DirectEntryToShedSummary,
): ShedGatePassCardView {
  return {
    id: pass.id,
    kind: 'receiving-gate-pass',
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
    stockFilterLabel: null,
    totalBags: pass.totalBags,
    lots: pass.lots.map((lot) => ({
      id: lot.id,
      sizeLabel: lot.sizeLabel,
      initialQuantity: lot.initialQuantity,
      currentQuantity: lot.currentQuantity,
      sourceBalanceAfter: null,
      lotNumber: lot.lotNumber,
    })),
    remarks: pass.remarks,
    createdByName: pass.createdByName,
    voidedAt: pass.voidedAt,
    voidedReason: pass.voidedReason,
    commodityId: pass.commodityId,
    isGradedRestock: pass.isGradedRestock,
  }
}
