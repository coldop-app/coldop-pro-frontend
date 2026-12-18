import { format } from 'date-fns'
import type ExcelJS from 'exceljs'
import type {
  StockLedgerPdfData,
  StockLedgerPdfRow,
} from '@/features/people/stock-ledger/utils/build-stock-ledger-pdf-data'
import {
  COLDOP_BRANDING,
  EXPORT_INTEGER_NUM_FMT,
  EXPORT_THEME_COLORS,
} from '@/lib/export-report-theme'
import type {
  ExcelPreviewRow,
  ExcelPreviewStockSummary,
} from '@/lib/excel-preview-tab'

const COLORS = EXPORT_THEME_COLORS

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'thin', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
}

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'medium', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
}

const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'thin', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
}

const FILLS = {
  group: {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.primaryMutedFill },
  } satisfies ExcelJS.Fill,
  section: {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.primarySoftFill },
  } satisfies ExcelJS.Fill,
  header: {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.mutedFill },
  } satisfies ExcelJS.Fill,
  total: {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: COLORS.primarySoftFill },
  } satisfies ExcelJS.Fill,
}

const ALIGN_CENTER = {
  horizontal: 'center',
  vertical: 'middle',
  wrapText: true,
} satisfies Partial<ExcelJS.Alignment>

const ALIGN_HEADER_LEFT = {
  horizontal: 'left',
  vertical: 'middle',
  wrapText: true,
} satisfies Partial<ExcelJS.Alignment>

const ALIGN_FILTER_LEFT = {
  horizontal: 'left',
  vertical: 'top',
  wrapText: true,
} satisfies Partial<ExcelJS.Alignment>

function bodyFont(
  bold = false,
  colorArgb: string = COLORS.foreground,
): Partial<ExcelJS.Font> {
  return {
    name: 'Calibri',
    size: 10,
    bold,
    color: { argb: colorArgb },
  }
}

function headerFont(): Partial<ExcelJS.Font> {
  return {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: COLORS.primary },
  }
}

function titleFont(size: number): Partial<ExcelJS.Font> {
  return {
    name: 'Calibri',
    size,
    bold: true,
    color: { argb: COLORS.primary },
  }
}

function metadataFont(): Partial<ExcelJS.Font> {
  return {
    name: 'Calibri',
    size: 10,
    color: { argb: COLORS.mutedForeground },
  }
}

const COLUMN_WIDTHS: Record<string, number> = {
  Date: 14,
  'Gate Pass No': 11,
  'Manual Parchi': 14,
  Variety: 12,
  Filter: 10,
  Marka: 10,
  'Total Bags': 11,
  'Cumulative Total': 14,
  Remarks: 16,
}

const DEFAULT_COLUMN_WIDTH = 10
const SIZE_COLUMN_WIDTH = 12
const ROW_LINE_HEIGHT = 15
const MIN_BODY_ROW_HEIGHT = 18

function getColumnWidths(headers: string[], sizeColumns: string[]): number[] {
  const sizeSet = new Set(sizeColumns)
  return headers.map((header) => {
    if (sizeSet.has(header)) return SIZE_COLUMN_WIDTH
    return COLUMN_WIDTHS[header] ?? DEFAULT_COLUMN_WIDTH
  })
}

function estimateWrappedLineCount(text: string, columnWidth: number): number {
  const charsPerLine = Math.max(4, Math.floor(columnWidth))
  return text.split('\n').reduce((total, line) => {
    if (line.length === 0) return total + 1
    return total + Math.ceil(line.length / charsPerLine)
  }, 0)
}

function calculateBodyRowHeight(
  values: Array<string | number>,
  columnWidths: number[],
): number {
  let maxLines = 1
  for (let index = 0; index < values.length; index++) {
    const value = values[index]
    if (typeof value !== 'string' || value === '' || value === '—') continue
    const lines = estimateWrappedLineCount(
      value,
      columnWidths[index] ?? DEFAULT_COLUMN_WIDTH,
    )
    maxLines = Math.max(maxLines, lines)
  }
  return Math.max(MIN_BODY_ROW_HEIGHT, maxLines * ROW_LINE_HEIGHT)
}

export type StockLedgerPreviewData = {
  title: string
  subtitle: string
  dateLabel: string
  exportedRowCount: number
  fileName: string
  headers: string[]
  rows: ExcelPreviewRow[]
  farmerName: string
  farmerAddress?: string
  metaLines: string[]
  filterSummaryLines: string[]
  stockSummary?: ExcelPreviewStockSummary
}

export type StockLedgerExcelPackage = {
  buffer: ArrayBuffer
  fileName: string
  preview: StockLedgerPreviewData
}

export type BuildStockLedgerExcelPackageInput = {
  reportData: StockLedgerPdfData
  coldStorageName: string
  coldStorageAddress?: string
  filterSummaryLines?: string[]
  generatedAt?: Date
}

function buildHeaders(
  sizeColumns: string[],
  showStockFilter: boolean,
  showMarka: boolean,
): string[] {
  return [
    'Date',
    'Gate Pass No',
    'Manual Parchi',
    'Variety',
    ...(showStockFilter ? ['Filter'] : []),
    ...(showMarka ? ['Marka'] : []),
    ...sizeColumns,
    'Total Bags',
    'Cumulative Total',
    'Remarks',
  ]
}

function rowValues(
  row: StockLedgerPdfRow,
  sizeColumns: string[],
  showStockFilter: boolean,
  showMarka: boolean,
): Array<string | number> {
  return [
    row.date,
    row.gatePass,
    row.manualParchi,
    row.variety,
    ...(showStockFilter ? [row.stockFilter] : []),
    ...(showMarka ? [row.marka] : []),
    ...sizeColumns.map((size) => row.sizes[size] ?? '—'),
    row.rowBags,
    row.runningTotal,
    row.remarks,
  ]
}

function createSectionTitleRow(
  title: string,
  columnCount: number,
): ExcelPreviewRow {
  return {
    values: [title, ...Array.from({ length: columnCount - 1 }, () => '')],
    isSectionTitle: true,
  }
}

function createTotalsBodyRow(values: Array<string | number>): ExcelPreviewRow {
  return {
    values,
    isTotalsRow: true,
    boldByColumn: values.map(() => true),
  }
}

function createTotalsRowValues(
  headers: string[],
  label: string,
  footerSizes: Record<string, number>,
  closingBalance: number,
  sizeColumns: string[],
  rowBagsTotal: number,
): Array<string | number> {
  return headers.map((header, index) => {
    if (index === 0) return label
    if (sizeColumns.includes(header)) return footerSizes[header] ?? 0
    if (header === 'Total Bags') return rowBagsTotal
    if (header === 'Cumulative Total') return closingBalance
    return ''
  })
}

function buildStockSummaryPreview(
  data: StockLedgerPdfData,
): ExcelPreviewStockSummary | undefined {
  if (!data.stockSummary) return undefined

  const sizeLabels = data.stockSummary.sizes.map((s) => s.label)
  const sizeIds = data.stockSummary.sizes.map((s) => s.id)

  const rows = data.stockSummary.varieties.map((variety) => {
    const values: Array<string | number> = [variety.label]
    let total = 0
    for (const sizeId of sizeIds) {
      const match = data.stockSummary!.cells.find(
        (cell) =>
          cell.varietyId === variety.id && cell.commoditySizeId === sizeId,
      )
      const value = match?.current ?? 0
      total += value
      values.push(value)
    }
    values.push(total)
    return values
  })

  const footer: Array<string | number> = ['Bag Total']
  for (const sizeId of sizeIds) {
    footer.push(
      data.stockSummary.cells
        .filter((cell) => cell.commoditySizeId === sizeId)
        .reduce((sum, cell) => sum + cell.current, 0),
    )
  }
  footer.push(data.stockSummary.totals.current)

  return {
    headers: ['Varieties', ...sizeLabels, 'Total'],
    rows,
    footer,
  }
}

function sanitizeColdStorageName(coldStorageName: string): string {
  return (
    coldStorageName
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, ' ') || 'Cold Storage'
  )
}

function getExportDateLabel(date: Date): string {
  return format(date, 'do MMM yyyy, h:mm a')
}

function ledgerRowsToPreviewRows(
  rows: StockLedgerPdfRow[],
  headers: string[],
  sizeColumns: string[],
  showStockFilter: boolean,
  showMarka: boolean,
): ExcelPreviewRow[] {
  return rows.map((row) => ({
    values: rowValues(row, sizeColumns, showStockFilter, showMarka),
    isGroupedOrAggregatedRow: Boolean(row.isOpeningBalance),
    boldByColumn: headers.map((_, index) =>
      Boolean(row.isOpeningBalance && index === 0),
    ),
  }))
}

export function hasStockLedgerExportRows(reportData: StockLedgerPdfData): boolean {
  return reportData.incomingLedger.length > 0 || reportData.outgoingLedger.length > 0
}

export function buildStockLedgerPreviewData({
  reportData,
  coldStorageName,
  filterSummaryLines,
  generatedAt = new Date(),
}: BuildStockLedgerExcelPackageInput): StockLedgerPreviewData {
  if (!hasStockLedgerExportRows(reportData)) {
    throw new Error('No rows to export. Adjust filters or load report data.')
  }

  const headers = buildHeaders(
    reportData.sizeColumns,
    reportData.showStockFilter,
    reportData.showMarka,
  )
  const columnCount = headers.length

  const incomingBody = ledgerRowsToPreviewRows(
    reportData.incomingLedger,
    headers,
    reportData.sizeColumns,
    reportData.showStockFilter,
    reportData.showMarka,
  )
  const outgoingBody = ledgerRowsToPreviewRows(
    reportData.outgoingLedger,
    headers,
    reportData.sizeColumns,
    reportData.showStockFilter,
    reportData.showMarka,
  )

  const incomingTotals = createTotalsRowValues(
    headers,
    reportData.incomingFooterLabel,
    reportData.incomingFooterSizes,
    reportData.incomingClosingBalance,
    reportData.sizeColumns,
    reportData.stats.incoming.bags,
  )
  const outgoingTotals = createTotalsRowValues(
    headers,
    reportData.outgoingFooterLabel,
    reportData.outgoingFooterSizes,
    reportData.outgoingClosingBalance,
    reportData.sizeColumns,
    reportData.stats.outgoing.bags,
  )

  const safeName = sanitizeColdStorageName(coldStorageName)
  const fileName = `farmer-stock-ledger_${format(generatedAt, 'yyyy-MM-dd')}.xlsx`

  return {
    title: safeName,
    subtitle: 'Farmer Stock Ledger',
    dateLabel: getExportDateLabel(generatedAt),
    exportedRowCount: incomingBody.length + outgoingBody.length,
    fileName,
    headers,
    rows: [
      createSectionTitleRow('Incoming Details', columnCount),
      ...incomingBody,
      createTotalsBodyRow(incomingTotals),
      createSectionTitleRow('Outgoing Details', columnCount),
      ...outgoingBody,
      createTotalsBodyRow(outgoingTotals),
    ],
    farmerName: reportData.farmer.name,
    farmerAddress:
      reportData.farmer.address !== '—'
        ? reportData.farmer.address
        : undefined,
    metaLines: [
      `Account: ${reportData.farmer.accountNumber}`,
      `Mobile: ${reportData.farmer.phoneNumber}`,
    ],
    filterSummaryLines:
      filterSummaryLines ??
      (reportData.filterSummary.length > 0
        ? reportData.filterSummary
        : ['Filters: none applied']),
    stockSummary: buildStockSummaryPreview(reportData),
  }
}

function styleHeaderCells(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.fill = FILLS.header
    cell.border = HEADER_BORDER
    cell.font = headerFont() as ExcelJS.Font
    cell.alignment = ALIGN_CENTER
  })
}

function styleBodyRow(
  excelRow: ExcelJS.Row,
  dataRow: ExcelPreviewRow,
  columnCount: number,
  columnWidths: number[],
) {
  excelRow.height = calculateBodyRowHeight(dataRow.values, columnWidths)

  const rowFill = dataRow.isSectionTitle
    ? FILLS.section
    : dataRow.isTotalsRow || dataRow.isGroupedOrAggregatedRow
      ? FILLS.total
      : undefined

  for (let columnNumber = 1; columnNumber <= columnCount; columnNumber++) {
    const cell = excelRow.getCell(columnNumber)
    if (rowFill) cell.fill = rowFill
    cell.border = dataRow.isTotalsRow ? TOTAL_BORDER : THIN_BORDER

    const isBold =
      dataRow.isSectionTitle ||
      dataRow.isTotalsRow ||
      dataRow.boldByColumn?.[columnNumber - 1] === true

    cell.font = (
      dataRow.isSectionTitle ||
      dataRow.isTotalsRow ||
      dataRow.isGroupedOrAggregatedRow
        ? bodyFont(true, COLORS.primary)
        : isBold
          ? bodyFont(true)
          : bodyFont()
    ) as ExcelJS.Font

    const cellValue = dataRow.values[columnNumber - 1]
    cell.alignment = ALIGN_CENTER
    if (typeof cellValue === 'number') {
      cell.numFmt = EXPORT_INTEGER_NUM_FMT
    }
  }
}

function applyFarmerDetailsToCell(
  cell: ExcelJS.Cell,
  farmerName: string,
  farmerAddress?: string,
) {
  const richText: ExcelJS.RichText[] = [
    {
      font: {
        name: 'Calibri',
        size: 10,
        color: { argb: COLORS.mutedForeground },
      },
      text: 'Farmer: ',
    },
    {
      font: {
        name: 'Calibri',
        size: 11,
        bold: true,
        color: { argb: COLORS.foreground },
      },
      text: farmerName,
    },
  ]

  if (farmerAddress) {
    richText.push(
      {
        font: {
          name: 'Calibri',
          size: 10,
          color: { argb: COLORS.mutedForeground },
        },
        text: '  |  Address: ',
      },
      {
        font: {
          name: 'Calibri',
          size: 11,
          bold: true,
          color: { argb: COLORS.foreground },
        },
        text: farmerAddress,
      },
    )
  }

  cell.value = { richText }
}

function applyBrandingToCell(cell: ExcelJS.Cell) {
  cell.value = {
    richText: [
      {
        font: {
          name: 'Calibri',
          size: 9,
          color: { argb: COLORS.mutedForeground },
        },
        text: COLDOP_BRANDING.label,
      },
      {
        font: {
          name: 'Calibri',
          size: 9,
          bold: true,
          color: { argb: COLORS.primary },
        },
        text: COLDOP_BRANDING.name,
      },
    ],
  }
}

function columnLetter(index: number): string {
  let n = index
  let s = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    s = String.fromCharCode(65 + rem) + s
    n = Math.floor((n - 1) / 26)
  }
  return s
}

export async function buildStockLedgerExcelPackage(
  input: BuildStockLedgerExcelPackageInput,
): Promise<StockLedgerExcelPackage> {
  const generatedAt = input.generatedAt ?? new Date()
  const preview = buildStockLedgerPreviewData({ ...input, generatedAt })
  const { reportData } = input
  const filterSummaryLines = preview.filterSummaryLines

  const ExcelJSModule = (await import('exceljs')).default
  const headers = preview.headers
  const columnCount = headers.length
  const columnWidths = getColumnWidths(headers, reportData.sizeColumns)
  const lastCol = columnLetter(columnCount)

  const workbook = new ExcelJSModule.Workbook()
  workbook.creator = preview.title
  workbook.company = COLDOP_BRANDING.name
  workbook.created = generatedAt

  const worksheet = workbook.addWorksheet('Farmer Stock Ledger', {
    views: [{ showGridLines: false }],
  })

  worksheet.mergeCells(`A1:${lastCol}1`)
  const titleRow = worksheet.getRow(1)
  titleRow.height = 28
  titleRow.getCell(1).value = preview.title
  titleRow.getCell(1).font = titleFont(16) as ExcelJS.Font
  titleRow.getCell(1).alignment = ALIGN_HEADER_LEFT

  worksheet.mergeCells(`A2:${lastCol}2`)
  const reportRow = worksheet.getRow(2)
  reportRow.height = 22
  reportRow.getCell(1).value = preview.subtitle
  reportRow.getCell(1).font = titleFont(13) as ExcelJS.Font
  reportRow.getCell(1).alignment = ALIGN_HEADER_LEFT

  const metadataText = [
    `Generated: ${format(generatedAt, 'do MMM yyyy, h:mm a')}`,
    `${preview.exportedRowCount.toLocaleString('en-IN')} ${
      preview.exportedRowCount === 1 ? 'ledger row' : 'ledger rows'
    }`,
    ...preview.metaLines,
  ].join('  |  ')

  worksheet.mergeCells(`A3:${lastCol}3`)
  const farmerRow = worksheet.getRow(3)
  farmerRow.height = 20
  applyFarmerDetailsToCell(
    farmerRow.getCell(1),
    preview.farmerName,
    preview.farmerAddress,
  )
  farmerRow.getCell(1).alignment = ALIGN_HEADER_LEFT

  worksheet.mergeCells(`A4:${lastCol}4`)
  const metadataRow = worksheet.getRow(4)
  metadataRow.height = 18
  metadataRow.getCell(1).value = metadataText
  metadataRow.getCell(1).font = metadataFont() as ExcelJS.Font
  metadataRow.getCell(1).alignment = ALIGN_HEADER_LEFT

  worksheet.mergeCells(`A5:${lastCol}5`)
  const filterRow = worksheet.getRow(5)
  filterRow.height = filterSummaryLines.length > 0 ? 36 : 14
  filterRow.getCell(1).value =
    filterSummaryLines.length > 0
      ? filterSummaryLines.join('\n')
      : 'Filters: none applied'
  filterRow.getCell(1).font = metadataFont() as ExcelJS.Font
  filterRow.getCell(1).alignment = ALIGN_FILTER_LEFT

  worksheet.mergeCells(`A6:${lastCol}6`)
  const brandingRow = worksheet.getRow(6)
  brandingRow.height = 16
  applyBrandingToCell(brandingRow.getCell(1))
  brandingRow.getCell(1).alignment = ALIGN_HEADER_LEFT

  worksheet.getRow(7).height = 8

  if (preview.stockSummary) {
    const summaryTitle: ExcelPreviewRow = {
      values: [
        'Stock Summary',
        ...Array.from({ length: columnCount - 1 }, () => ''),
      ],
      isSectionTitle: true,
    }
    const summaryTitleRow = worksheet.addRow(summaryTitle.values)
    styleBodyRow(summaryTitleRow, summaryTitle, columnCount, columnWidths)

    const paddedHeaders = [
      ...preview.stockSummary.headers,
      ...Array(
        Math.max(0, columnCount - preview.stockSummary.headers.length),
      ).fill(''),
    ].slice(0, columnCount)
    const summaryHeaderRow = worksheet.addRow(paddedHeaders)
    summaryHeaderRow.height = 22
    styleHeaderCells(summaryHeaderRow)

    for (const summaryValues of preview.stockSummary.rows) {
      const padded = [
        ...summaryValues,
        ...Array(Math.max(0, columnCount - summaryValues.length)).fill(''),
      ].slice(0, columnCount)
      const bodyRow: ExcelPreviewRow = { values: padded }
      const excelRow = worksheet.addRow(padded)
      styleBodyRow(excelRow, bodyRow, columnCount, columnWidths)
    }

    const paddedFooter = [
      ...preview.stockSummary.footer,
      ...Array(
        Math.max(0, columnCount - preview.stockSummary.footer.length),
      ).fill(''),
    ].slice(0, columnCount)
    const footerRow = worksheet.addRow(paddedFooter)
    footerRow.height = 22
    for (let col = 1; col <= columnCount; col++) {
      const cell = footerRow.getCell(col)
      cell.fill = FILLS.total
      cell.border = TOTAL_BORDER
      cell.font = bodyFont(true, COLORS.primary) as ExcelJS.Font
      cell.alignment = ALIGN_CENTER
      if (typeof paddedFooter[col - 1] === 'number') {
        cell.numFmt = EXPORT_INTEGER_NUM_FMT
      }
    }

    worksheet.addRow([])
  }

  function writeLedgerBlock(rows: ExcelPreviewRow[]) {
    for (const row of rows) {
      if (row.isSectionTitle) {
        const sectionRow = worksheet.addRow(row.values)
        styleBodyRow(sectionRow, row, columnCount, columnWidths)

        const headerRow = worksheet.addRow(headers)
        headerRow.height = 22
        styleHeaderCells(headerRow)
        continue
      }

      if (row.isTotalsRow) {
        const totalsRow = worksheet.addRow(row.values)
        totalsRow.height = 22
        for (let col = 1; col <= columnCount; col++) {
          const rawVal = row.values[col - 1]
          const cell = totalsRow.getCell(col)
          cell.fill = FILLS.total
          cell.border = TOTAL_BORDER
          cell.font = bodyFont(true, COLORS.primary) as ExcelJS.Font
          cell.alignment = ALIGN_CENTER
          if (typeof rawVal === 'number') {
            cell.numFmt = EXPORT_INTEGER_NUM_FMT
          }
        }
        continue
      }

      const excelRow = worksheet.addRow(row.values)
      styleBodyRow(excelRow, row, columnCount, columnWidths)
    }
  }

  const outgoingSectionIndex = preview.rows.findIndex(
    (row) =>
      row.isSectionTitle && String(row.values[0] ?? '').startsWith('Outgoing'),
  )
  const incomingRows =
    outgoingSectionIndex === -1
      ? preview.rows
      : preview.rows.slice(0, outgoingSectionIndex)
  const outgoingRows =
    outgoingSectionIndex === -1
      ? []
      : preview.rows.slice(outgoingSectionIndex)

  writeLedgerBlock(incomingRows)
  if (outgoingRows.length > 0) {
    worksheet.addRow([])
    writeLedgerBlock(outgoingRows)
  }

  worksheet.columns = headers.map((header, index) => ({
    key: header,
    width: columnWidths[index],
  }))

  worksheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.4,
      right: 0.4,
      top: 0.5,
      bottom: 0.5,
      header: 0.2,
      footer: 0.2,
    },
  }

  worksheet.headerFooter.oddFooter = `&C${COLDOP_BRANDING.label}&"Calibri,Bold"${COLDOP_BRANDING.name}`

  const buffer = (await workbook.xlsx.writeBuffer()) as ArrayBuffer
  return {
    buffer,
    fileName: preview.fileName,
    preview,
  }
}

export async function exportStockLedgerExcel(
  input: BuildStockLedgerExcelPackageInput,
): Promise<StockLedgerExcelPackage> {
  const pkg = await buildStockLedgerExcelPackage(input)
  const { downloadBlob } = await import('@/lib/download-blob')
  const blob = new Blob([new Uint8Array(pkg.buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  downloadBlob(blob, pkg.fileName)
  return pkg
}
