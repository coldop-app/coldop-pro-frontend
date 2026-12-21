import type { LabourChargeInput } from '@/features/incoming/wizard/charges-form'
import type { ReceivingFormValues } from '@/features/shed/schemas/receiving-form-schema'
import { sumDirectShedQuantityBags } from '@/features/shed/schemas/direct-shed-form-schema'

function toEntryDate(isoDatetime: string): string {
  const date = new Date(isoDatetime)
  if (Number.isNaN(date.getTime())) {
    return isoDatetime.slice(0, 10)
  }
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function optionalText(value: string | undefined | null): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export type CreateReceivingGatePassBody = {
  organizationId: string
  tradingLedgerId: string
  commodityId: string
  varietyId: string
  shedOptionId: string
  entryDate: string
  manualParchiNumber?: string | null
  remarks?: string | null
  lots: { commoditySizeId: string; quantity: number }[]
  charges: {
    chargeId: string
    quantity: number
    labourThekedarLedgerId: string
  }[]
}

/** Map validated receiving wizard values to POST /receiving-gate-passes body. */
export function toCreateReceivingGatePassInput(
  organizationId: string,
  values: ReceivingFormValues,
  labourCharges: LabourChargeInput[] = [],
): CreateReceivingGatePassBody {
  const lotsBySize = new Map<string, number>()

  for (const row of values.quantities) {
    const qty = row.qty ?? 0
    const sizeId = row.size.trim()
    if (qty <= 0 || sizeId === '') continue
    lotsBySize.set(sizeId, (lotsBySize.get(sizeId) ?? 0) + qty)
  }

  const totalBags = sumDirectShedQuantityBags(values.quantities)

  return {
    organizationId,
    tradingLedgerId: values.tradingLedgerId,
    commodityId: values.commodityId,
    varietyId: values.varietyId,
    shedOptionId: values.shedOptionId,
    entryDate: toEntryDate(values.date),
    manualParchiNumber: optionalText(values.manualParchiNumber),
    remarks: optionalText(values.remarks),
    lots: [...lotsBySize.entries()].map(([commoditySizeId, quantity]) => ({
      commoditySizeId,
      quantity,
    })),
    charges: labourCharges.map((charge) => ({
      chargeId: charge.chargeId,
      quantity: totalBags,
      labourThekedarLedgerId: charge.labourThekedarLedgerId,
    })),
  }
}
