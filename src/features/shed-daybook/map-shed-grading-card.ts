import type { ShedGradingSummary } from '@/features/shed/types'
import type { ShedGatePassCardView } from '@/features/shed-daybook/types'

/** Map a shed grading API row into the shed daybook card view model. */
export function mapShedGradingToCardView(pass: ShedGradingSummary): ShedGatePassCardView {
  return {
    id: pass.id,
    kind: 'shed-grading',
    gatePassNumber: pass.gradingNumber,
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
    totalBags: pass.totalOutputQuantity,
    lots: pass.outputs.map((line) => ({
      id: line.id,
      sizeLabel: line.sizeLabel,
      initialQuantity: line.quantity,
      currentQuantity: line.quantity,
      sourceBalanceAfter: null,
      lotNumber: null,
    })),
    remarks: pass.remarks,
    createdByName: pass.createdByName,
    voidedAt: pass.voidedAt,
    voidedReason: pass.voidedReason,
    gradingTotals: {
      inputQuantity: pass.totalInputQuantity,
      outputQuantity: pass.totalOutputQuantity,
      wastageQuantity: pass.totalWastageQuantity,
      inputWeight: pass.totalInputWeight,
      outputWeight: pass.totalOutputWeight,
      wastageWeight: pass.totalWastageWeight,
    },
    gradingInputs: pass.inputs.map((line) => ({
      id: line.id,
      sourcePassNumber: line.sourcePassNumber,
      sourceKind: line.sourceKind,
      sizeLabel: line.sizeLabel,
      quantityTaken: line.quantityTaken,
      weightTaken: line.weightTaken,
    })),
    gradingOutputs: pass.outputs.map((line) => ({
      id: line.id,
      sizeLabel: line.sizeLabel,
      quantity: line.quantity,
      weight: line.weight,
    })),
  }
}
