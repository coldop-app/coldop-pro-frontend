import type { IncomingGatePassSummary } from '@/features/incoming/types'

const EMPTY = '—'

export type IncomingGatePassPdfBagRow = {
  bagSize: string
  location: string
  lotNumber: string | null
  initialQty: number
}

export type IncomingGatePassReceiptPdfData = {
  gatePassLabel: string
  manualParchi: string | null
  accountNo: string
  farmerName: string
  variety: string
  date: string
  createdBy: string
  truckNo: string | null
  remarks: string | null
  bagRows: IncomingGatePassPdfBagRow[]
  totalInitialQuantity: number
  hasLotNumbers: boolean
  isVoided: boolean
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

export function buildIncomingGatePassPdfData(
  gatePass: IncomingGatePassSummary,
): IncomingGatePassReceiptPdfData {
  const bagRows: IncomingGatePassPdfBagRow[] = gatePass.lots.map((lot) => ({
    bagSize: lot.sizeLabel,
    location: lot.locationLabel || EMPTY,
    lotNumber: lot.lotNumber?.trim() || null,
    initialQty: lot.initialQuantity,
  }))

  const totalInitialQuantity = bagRows.reduce((sum, row) => sum + row.initialQty, 0)
  const hasLotNumbers = bagRows.some((row) => Boolean(row.lotNumber))

  return {
    gatePassLabel: `#${gatePass.gatePassNumber.toLocaleString('en-IN')}`,
    manualParchi: gatePass.manualParchiNumber?.trim() || null,
    accountNo: `#${gatePass.accountNumber}`,
    farmerName: gatePass.farmerName,
    variety: gatePass.varietyLabel?.trim() || EMPTY,
    date: formatEntryDate(gatePass.entryDate),
    createdBy: gatePass.createdByName || EMPTY,
    truckNo: gatePass.truckNumber?.trim() || null,
    remarks: gatePass.remarks?.trim() || null,
    bagRows,
    totalInitialQuantity,
    hasLotNumbers,
    isVoided: gatePass.status === 'voided',
  }
}
