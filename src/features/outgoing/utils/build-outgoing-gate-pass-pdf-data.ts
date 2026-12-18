import type { OutgoingGatePassSummary } from '@/features/outgoing/types'

const EMPTY = '—'

export type OutgoingGatePassPdfOrderRow = {
  bagSize: string
  variety: string
  location: string
  refGatePassNo: number | null
  issuedQty: number
}

export type OutgoingGatePassReceiptPdfData = {
  gatePassLabel: string
  manualParchi: string | null
  accountNo: string
  farmerName: string
  variety: string
  date: string
  createdBy: string
  truckNo: string | null
  fromLocation: string | null
  toLocation: string | null
  isVoided: boolean
  voidedReason: string | null
  orderRows: OutgoingGatePassPdfOrderRow[]
  totalIssued: number
  remarks: string | null
}

function formatEntryDate(entryDate: string): string {
  const parsed = new Date(`${entryDate}T00:00:00+05:30`)
  if (Number.isNaN(parsed.getTime())) return entryDate
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed)
}

export function buildOutgoingGatePassPdfData(
  gatePass: OutgoingGatePassSummary,
): OutgoingGatePassReceiptPdfData {
  const orderRows: OutgoingGatePassPdfOrderRow[] = gatePass.lots.map((lot) => ({
    bagSize: lot.sizeLabel,
    variety: lot.varietyLabel?.trim() || gatePass.commodityLabel?.trim() || EMPTY,
    location: lot.locationLabel?.trim() || EMPTY,
    refGatePassNo: lot.sourceGatePassNumber > 0 ? lot.sourceGatePassNumber : null,
    issuedQty: lot.quantity,
  }))

  const totalIssued = orderRows.reduce((sum, row) => sum + row.issuedQty, 0)
  const primaryVariety =
    gatePass.lots.find((lot) => lot.varietyLabel?.trim())?.varietyLabel?.trim() ||
    gatePass.commodityLabel?.trim() ||
    EMPTY

  return {
    gatePassLabel: `OGP #${gatePass.gatePassNumber.toLocaleString('en-IN')}`,
    manualParchi: gatePass.manualParchiNumber?.trim() || null,
    accountNo: `#${gatePass.accountNumber}`,
    farmerName: gatePass.farmerName,
    variety: primaryVariety,
    date: formatEntryDate(gatePass.entryDate),
    createdBy: gatePass.createdByName || EMPTY,
    truckNo: gatePass.truckNumber?.trim()
      ? gatePass.truckNumber.trim().toUpperCase()
      : null,
    fromLocation: gatePass.fromLocation?.trim() || null,
    toLocation: gatePass.toLocation?.trim() || null,
    isVoided: gatePass.status === 'voided',
    voidedReason: gatePass.voidedReason?.trim() || null,
    orderRows,
    totalIssued,
    remarks: gatePass.remarks?.trim() || null,
  }
}
