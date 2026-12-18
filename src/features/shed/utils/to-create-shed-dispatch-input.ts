import {
  getActiveShedDispatchBagLines,
  type ShedDispatchFormValues,
} from '@/features/shed/schemas/shed-dispatch-form-schema'
import type {
  CreateShedDispatchInput,
  ShedDispatchAllocationProposal,
} from '@/features/shed/types'

function optionalTrim(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function entryDateFromForm(dateIso: string): string {
  return dateIso.slice(0, 10)
}

/** Map form values + FIFO allocations into the create shed dispatch API body. */
export function toCreateShedDispatchInput(input: {
  values: ShedDispatchFormValues
  allocations: ShedDispatchAllocationProposal[]
}): CreateShedDispatchInput {
  const { values, allocations } = input
  const farmerAccountId = optionalTrim(values.farmerAccountId)

  return {
    dispatchKind: values.dispatchKind,
    ...(values.dispatchKind === 'farmer' && farmerAccountId
      ? { farmerAccountId }
      : {}),
    entryDate: entryDateFromForm(values.date),
    manualGatePassNo: optionalTrim(values.manualGatePassNo),
    fromLocation: values.from.trim(),
    toLocation: values.to.trim(),
    truckNumber: values.truckNumber.trim(),
    transportCompany: optionalTrim(values.transportCompany),
    lsNo: optionalTrim(values.lsNo),
    driverName: optionalTrim(values.driverName),
    driverMobile: optionalTrim(values.driverMobile),
    netWeight: values.netWeight ?? null,
    remarks: optionalTrim(values.remarks),
    allocations: allocations
      .filter((row) => row.quantity > 0)
      .map((row) => ({
        sourceType: row.sourceType,
        sourceLotId: row.sourceLotId,
        quantityIssued: row.quantity,
      })),
  }
}

export function buildAllocationRequestLines(
  values: ShedDispatchFormValues,
): Array<{ varietyId: string; commoditySizeId: string; quantity: number }> {
  return getActiveShedDispatchBagLines(values.bagLines).map((row) => ({
    varietyId: row.varietyId,
    commoditySizeId: row.sizeId,
    quantity: row.quantityIssued as number,
  }))
}

export function allocationTotalsMatchBagLines(
  values: ShedDispatchFormValues,
  allocations: ShedDispatchAllocationProposal[],
): boolean {
  const requested = new Map<string, number>()
  for (const row of getActiveShedDispatchBagLines(values.bagLines)) {
    const key = `${row.varietyId}::${row.sizeId}`
    requested.set(key, (requested.get(key) ?? 0) + (row.quantityIssued ?? 0))
  }

  const taken = new Map<string, number>()
  for (const row of allocations) {
    if (row.quantity <= 0) continue
    const key = `${row.varietyId}::${row.commoditySizeId}`
    taken.set(key, (taken.get(key) ?? 0) + row.quantity)
  }

  if (requested.size !== taken.size) return false
  for (const [key, qty] of requested) {
    if ((taken.get(key) ?? 0) !== qty) return false
  }
  return true
}
