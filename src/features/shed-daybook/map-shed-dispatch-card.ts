import type { ShedDispatchSummary } from '@/features/shed/types'
import type { ShedGatePassCardView } from '@/features/shed-daybook/types'

/** Map a shed dispatch API row into the shed daybook card view model. */
export function mapShedDispatchToCardView(pass: ShedDispatchSummary): ShedGatePassCardView {
  const varietyLabels = [...new Set(pass.lines.map((line) => line.varietyName).filter(Boolean))]
  const commodityLabels = [
    ...new Set(pass.lines.map((line) => line.commodityLabel).filter(Boolean)),
  ]

  return {
    id: pass.id,
    kind: 'shed-dispatch',
    gatePassNumber: pass.dispatchNumber,
    displayDate: pass.displayDate,
    entryDate: pass.entryDate,
    manualParchiNumber: pass.manualGatePassNo,
    status: pass.status,
    farmerName:
      pass.dispatchKind === 'owner'
        ? (pass.farmerName ?? 'Owned stock')
        : (pass.farmerName ?? '—'),
    accountNumber: pass.accountNumber ?? '—',
    farmerPhone: null,
    farmerAddress: '—',
    commodityLabel: commodityLabels.join(', ') || '—',
    varietyLabel: varietyLabels.join(', ') || '—',
    shedOptionLabel: '—',
    stockFilterLabel: pass.dispatchKind === 'owner' ? 'Owned' : null,
    totalBags: pass.totalBags,
    lots: pass.lines.map((line) => ({
      id: line.id,
      sizeLabel: line.sizeLabel,
      initialQuantity: line.quantityIssued,
      currentQuantity: line.quantityIssued,
      sourceBalanceAfter: line.sourceBalanceAfter,
      lotNumber: line.lotNumber,
    })),
    remarks: pass.remarks,
    createdByName: pass.createdByName,
    voidedAt: pass.voidedAt,
    voidedReason: pass.voidedReason,
    dispatchMeta: {
      truckNumber: pass.truckNumber,
      fromLocation: pass.fromLocation,
      toLocation: pass.toLocation,
      dispatchKind: pass.dispatchKind,
    },
  }
}
