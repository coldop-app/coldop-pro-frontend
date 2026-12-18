import type { StockTransferSummary } from '@/features/transfer-stock/types'

/** Query params accepted by `GET /stock-transfers/report` (without `organizationId`). */
export type StockTransferReportParams = {
  /** `YYYY-MM-DD` */
  fromDate?: string
  /** `YYYY-MM-DD` */
  toDate?: string
}

export type StockTransferReport = {
  stockTransfers: StockTransferSummary[]
  totalBags: number
  count: number
}

/** Filters that drive the API request plus the client-side text search. */
export type TransferStockReportFilters = {
  fromDate?: string
  toDate?: string
  q?: string
}

export const DEFAULT_TRANSFER_STOCK_REPORT_FILTERS: TransferStockReportFilters =
  {}
