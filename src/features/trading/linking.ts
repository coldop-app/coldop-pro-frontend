import type {
  CompanyDispatch,
  CompanyReceive,
  TradingDocument,
} from '@/features/trading/api.ts'
import { formatBalance } from '@/features/finances/shared/format-currency'

export type LinkKind = 'purchase' | 'sale'

export type StockMovement = {
  id: string
  number: number
  entryDate: string
  party: string
  variety: string
  size: string
  bags: number
}

export type LinkDraft = {
  targetId: string
  quantity: string
}

export function namesMatch(left: string, right: string) {
  return left.trim().toLowerCase() === right.trim().toLowerCase()
}

export function formatBags(value: number) {
  return `${value.toLocaleString('en-IN')} ${value === 1 ? 'bag' : 'bags'}`
}

export function productLabel(document: TradingDocument) {
  const lines = document.lines ?? []
  const variety = lines.map((line) => line.varietyName).join(', ') || '—'
  const size = lines.map((line) => line.bagSizeName).join(', ') || '—'
  return { variety, size }
}

export function productText(document: TradingDocument) {
  const product = productLabel(document)
  return `${product.variety} · ${product.size}`
}

export function linkStatus(linkedQuantity: number, remainingQuantity: number) {
  if (linkedQuantity <= 0) return { label: 'Open', variant: 'secondary' as const }
  if (remainingQuantity <= 0) return { label: 'Linked', variant: 'default' as const }
  return { label: 'Partial', variant: 'outline' as const }
}

export function receiveMatchesPurchase(receive: CompanyReceive, purchase: TradingDocument) {
  if (receive.tradingLedgerId !== purchase.tradingLedgerId) return false
  return (purchase.lines ?? []).some(
    (line) =>
      namesMatch(line.varietyName, receive.varietyName) &&
      (receive.sizeLabels ?? []).some((size) => namesMatch(size, line.bagSizeName)),
  )
}

export function dispatchMatchesBooking(dispatch: CompanyDispatch, booking: TradingDocument) {
  if (dispatch.tradingLedgerId !== booking.tradingLedgerId) return false
  return (booking.lines ?? []).some((line) =>
    (dispatch.lines ?? []).some(
      (row) =>
        namesMatch(row.varietyName, line.varietyName) &&
        namesMatch(row.sizeLabel, line.bagSizeName),
    ),
  )
}

export function receiveMovement(receive: CompanyReceive): StockMovement {
  return {
    id: receive.id,
    number: receive.gatePassNumber,
    entryDate: receive.entryDate,
    party: receive.tradingLedgerName,
    variety: receive.varietyName,
    size: (receive.sizeLabels ?? []).join(', ') || '—',
    bags: receive.totalBags,
  }
}

export function dispatchMovement(dispatch: CompanyDispatch): StockMovement {
  return {
    id: dispatch.id,
    number: dispatch.dispatchNumber,
    entryDate: dispatch.entryDate,
    party: dispatch.tradingLedgerName,
    variety: (dispatch.varietyNames ?? []).join(', ') || '—',
    size: (dispatch.sizeLabels ?? []).join(', ') || '—',
    bags: dispatch.totalBags,
  }
}

export function matchingRate(document: TradingDocument, movement: StockMovement) {
  const sizes = movement.size.split(',').map((value) => value.trim())
  const varieties = movement.variety.split(',').map((value) => value.trim())
  const line = (document.lines ?? []).find(
    (row) =>
      varieties.some((variety) => namesMatch(variety, row.varietyName)) &&
      sizes.some((size) => namesMatch(size, row.bagSizeName)),
  )
  return Number(line?.rate ?? document.lines?.[0]?.rate ?? 0)
}

export function sortDocuments(rows: TradingDocument[]) {
  return [...rows].sort((left, right) => {
    const leftOpen = (left.remainingQuantity ?? 0) > 0 ? 0 : 1
    const rightOpen = (right.remainingQuantity ?? 0) > 0 ? 0 : 1
    if (leftOpen !== rightOpen) return leftOpen - rightOpen
    return right.documentNumber - left.documentNumber
  })
}

export function defaultQuantity(bags: number, remaining: number) {
  return String(Math.min(bags, remaining))
}

export function resolveDraft(
  draft: LinkDraft,
  matches: StockMovement[],
  remaining: number,
): LinkDraft {
  if (remaining <= 0) return { targetId: '', quantity: '' }
  const selected = matches.find((row) => row.id === draft.targetId)
  if (selected) {
    return {
      targetId: selected.id,
      quantity: draft.quantity || defaultQuantity(selected.bags, remaining),
    }
  }
  if (matches.length === 1) {
    return {
      targetId: matches[0].id,
      quantity: draft.quantity || defaultQuantity(matches[0].bags, remaining),
    }
  }
  return { targetId: '', quantity: '' }
}

export function quantityIssue(quantity: string, maxQuantity: number) {
  const value = Number(quantity)
  if (!quantity.trim()) return 'Enter the bags to link.'
  if (!Number.isInteger(value) || value <= 0) return 'Enter a whole number of bags.'
  if (value > maxQuantity) return `Link up to ${formatBags(maxQuantity)}.`
  return null
}

export function groupByParty<T extends { party?: string; tradingLedgerName?: string }>(
  rows: T[],
) {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const party = row.party ?? row.tradingLedgerName ?? 'Unknown party'
    const current = groups.get(party) ?? []
    current.push(row)
    groups.set(party, current)
  }
  return [...groups.entries()].sort(([left], [right]) =>
    left.localeCompare(right, 'en', { sensitivity: 'base' }),
  )
}

export function isLinkablePurchase(document: TradingDocument) {
  return document.kind === 'entry' && document.status === 'posted'
}

export function isLinkableBooking(document: TradingDocument) {
  return document.kind === 'booking' && document.status === 'posted'
}

export function remainingToReceive(purchases: TradingDocument[], ledgerId: string) {
  return purchases
    .filter(
      (row) =>
        row.tradingLedgerId === ledgerId && isLinkablePurchase(row),
    )
    .reduce((sum, row) => sum + (row.remainingQuantity ?? 0), 0)
}

export function remainingToSend(sales: TradingDocument[], ledgerId: string) {
  return sales
    .filter((row) => row.tradingLedgerId === ledgerId && isLinkableBooking(row))
    .reduce((sum, row) => sum + (row.remainingQuantity ?? 0), 0)
}

export function tradingBalanceLabel(balance: number) {
  return formatBalance(balance, balance < 0 ? 'credit' : 'debit')
}

export function postedReceivesForLinking(receives: CompanyReceive[]) {
  return receives.filter((row) => !row.isGradedRestock && row.status === 'posted')
}

export function postedDispatchesForLinking(dispatches: CompanyDispatch[]) {
  return dispatches.filter((row) => row.status === 'posted' && row.tradingLedgerId)
}
