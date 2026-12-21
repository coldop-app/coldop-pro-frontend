import type {
  CompanyDispatch,
  CompanyReceive,
  TradingDocument,
} from '@/features/trading/api.ts'

export type PartyTradeSummary = {
  purchasedAmount: number
  soldAmount: number
  purchasedBags: number
  soldBags: number
  yetToReceive: number
  yetToDispatch: number
}

export type PurchaseStockMetric = 'purchased' | 'received' | 'yetToReceive'
export type SaleStockMetric = 'booked' | 'dispatched' | 'yetToDispatch'
export type TradeStockMetric = PurchaseStockMetric | SaleStockMetric

export type TradeStockMatrix = {
  varieties: string[]
  sizes: string[]
  quantities: Record<string, Record<string, number>>
  totals: Record<string, number>
}

const UNSPECIFIED = 'Unspecified'

function postedDocuments(rows: TradingDocument[], ledgerId: string) {
  return rows.filter(
    (row) => row.tradingLedgerId === ledgerId && row.status === 'posted',
  )
}

function lineRemaining(line: { quantity: number; linkedQuantity: number }) {
  return Math.max(0, line.quantity - line.linkedQuantity)
}

function labelOrUnspecified(value: string | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : UNSPECIFIED
}

function sortLabels(values: Iterable<string>) {
  return [...values].sort((left, right) =>
    left.localeCompare(right, 'en', { sensitivity: 'base' }),
  )
}

function emptyMatrix(): TradeStockMatrix {
  return { varieties: [], sizes: [], quantities: {}, totals: {} }
}

function addQuantity(
  matrix: TradeStockMatrix,
  variety: string,
  size: string,
  quantity: number,
) {
  if (quantity === 0) return
  const varietyLabel = labelOrUnspecified(variety)
  const sizeLabel = labelOrUnspecified(size)
  if (!matrix.varieties.includes(varietyLabel)) matrix.varieties.push(varietyLabel)
  if (!matrix.sizes.includes(sizeLabel)) matrix.sizes.push(sizeLabel)
  const row = matrix.quantities[varietyLabel] ?? {}
  row[sizeLabel] = (row[sizeLabel] ?? 0) + quantity
  matrix.quantities[varietyLabel] = row
  matrix.totals[varietyLabel] = (matrix.totals[varietyLabel] ?? 0) + quantity
}

function finalizeMatrix(matrix: TradeStockMatrix): TradeStockMatrix {
  matrix.varieties = sortLabels(matrix.varieties)
  matrix.sizes = sortLabels(matrix.sizes)
  return matrix
}

function receiveLots(receive: CompanyReceive) {
  if (receive.lots?.length) return receive.lots
  if (receive.sizeLabels.length === 1) {
    return [{ sizeLabel: receive.sizeLabels[0], quantity: receive.totalBags }]
  }
  return []
}

export function buildPartyTradeSummary(
  ledgerId: string,
  purchases: TradingDocument[],
  sales: TradingDocument[],
): PartyTradeSummary {
  const postedPurchases = postedDocuments(purchases, ledgerId)
  const postedSales = postedDocuments(sales, ledgerId)

  return {
    purchasedAmount: postedPurchases.reduce(
      (sum, row) => sum + Number(row.totalAmount),
      0,
    ),
    soldAmount: postedSales.reduce((sum, row) => sum + Number(row.totalAmount), 0),
    purchasedBags: postedPurchases.reduce((sum, row) => sum + row.totalQuantity, 0),
    soldBags: postedSales.reduce((sum, row) => sum + row.totalQuantity, 0),
    yetToReceive: postedPurchases
      .filter((row) => row.kind === 'entry')
      .reduce((sum, row) => sum + (row.remainingQuantity ?? 0), 0),
    yetToDispatch: postedSales
      .filter((row) => row.kind === 'booking')
      .reduce((sum, row) => sum + (row.remainingQuantity ?? 0), 0),
  }
}

export function buildPurchaseStockMatrix(
  ledgerId: string,
  metric: PurchaseStockMetric,
  purchases: TradingDocument[],
  receives: CompanyReceive[],
): TradeStockMatrix {
  const matrix = emptyMatrix()

  if (metric === 'received') {
    for (const receive of receives) {
      if (
        receive.tradingLedgerId !== ledgerId ||
        receive.status !== 'posted' ||
        receive.isGradedRestock
      ) {
        continue
      }
      for (const lot of receiveLots(receive)) {
        addQuantity(matrix, receive.varietyName, lot.sizeLabel, lot.quantity)
      }
    }
    return finalizeMatrix(matrix)
  }

  for (const purchase of postedDocuments(purchases, ledgerId)) {
    if (metric === 'yetToReceive' && purchase.kind !== 'entry') continue
    for (const line of purchase.lines ?? []) {
      const quantity =
        metric === 'yetToReceive' ? lineRemaining(line) : line.quantity
      addQuantity(matrix, line.varietyName, line.bagSizeName, quantity)
    }
  }

  return finalizeMatrix(matrix)
}

export function buildSaleStockMatrix(
  ledgerId: string,
  metric: SaleStockMetric,
  sales: TradingDocument[],
  dispatches: CompanyDispatch[],
): TradeStockMatrix {
  const matrix = emptyMatrix()

  if (metric === 'dispatched') {
    for (const dispatch of dispatches) {
      if (dispatch.tradingLedgerId !== ledgerId || dispatch.status !== 'posted') {
        continue
      }
      for (const line of dispatch.lines ?? []) {
        addQuantity(
          matrix,
          line.varietyName,
          line.sizeLabel,
          line.quantityIssued ?? 0,
        )
      }
    }
    return finalizeMatrix(matrix)
  }

  for (const sale of postedDocuments(sales, ledgerId)) {
    if (metric === 'yetToDispatch' && sale.kind !== 'booking') continue
    for (const line of sale.lines ?? []) {
      const quantity =
        metric === 'yetToDispatch' ? lineRemaining(line) : line.quantity
      addQuantity(matrix, line.varietyName, line.bagSizeName, quantity)
    }
  }

  return finalizeMatrix(matrix)
}

export function matrixGrandTotal(matrix: TradeStockMatrix) {
  return matrix.varieties.reduce(
    (sum, variety) => sum + (matrix.totals[variety] ?? 0),
    0,
  )
}

export function matrixFooterBySize(matrix: TradeStockMatrix) {
  const bySize = new Map<string, number>()
  for (const size of matrix.sizes) {
    let sum = 0
    for (const variety of matrix.varieties) {
      sum += matrix.quantities[variety]?.[size] ?? 0
    }
    bySize.set(size, sum)
  }
  return bySize
}

export function defaultLedgerTab(
  yetToReceive: number,
  yetToDispatch: number,
): 'purchase' | 'sale' {
  if (yetToReceive <= 0 && yetToDispatch > 0) return 'sale'
  return 'purchase'
}
