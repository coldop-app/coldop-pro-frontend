export type ExcelPreviewRow = {
  values: Array<string | number>
  boldByColumn?: boolean[]
  isGroupedOrAggregatedRow?: boolean
  isSectionTitle?: boolean
  isTotalsRow?: boolean
}

export type ExcelPreviewStockSummary = {
  headers: string[]
  rows: Array<Array<string | number>>
  footer: Array<string | number>
}

export type ExcelPreviewData = {
  title: string
  subtitle: string
  dateLabel: string
  exportedRowCount: number
  headers: string[]
  rows: ExcelPreviewRow[]
  totals?: Array<string | number>
  metaLines?: string[]
  stockSummary?: ExcelPreviewStockSummary
}

/** Cap HTML preview rows so large ledgers stay responsive in the browser tab. */
export const EXCEL_PREVIEW_MAX_ROWS = 400
