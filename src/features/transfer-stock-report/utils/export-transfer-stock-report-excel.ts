import { format } from 'date-fns'
import type ExcelJS from 'exceljs'
import type { TransferStockReportExportData } from '@/features/transfer-stock-report/utils/build-transfer-stock-report-pdf-data'
import type { ExcelPreviewRow } from '@/lib/excel-preview-tab'
import {
  COLDOP_BRANDING,
  EXPORT_INTEGER_NUM_FMT,
  EXPORT_THEME_COLORS,
} from '@/lib/export-report-theme'

const COLORS = EXPORT_THEME_COLORS

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: COLORS.border } },
  left: { style: 'thin', color: { argb: COLORS.border } },
  bottom: { style: 'thin', color: { argb: COLORS.border } },
  right: { style: 'thin', color: { argb: COLORS.border } },
}

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  ...THIN_BORDER,
  bottom: { style: 'medium', color: { argb: COLORS.border } },
}

const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  ...THIN_BORDER,
  top: { style: 'medium', color: { argb: COLORS.border } },
}

const FILLS = {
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

const ALIGN_CELL = {
  horizontal: 'center',
  vertical: 'middle',
  wrapText: true,
} satisfies Partial<ExcelJS.Alignment>

const ALIGN_LEFT = {
  horizontal: 'left',
  vertical: 'middle',
  wrapText: true,
} satisfies Partial<ExcelJS.Alignment>

const ALIGN_FILTER_LEFT = {
  horizontal: 'left',
  vertical: 'top',
  wrapText: true,
} satisfies Partial<ExcelJS.Alignment>

function font(
  options: { bold?: boolean; size?: number; color?: string } = {},
): ExcelJS.Font {
  return {
    name: 'Calibri',
    size: options.size ?? 10,
    bold: options.bold ?? false,
    color: { argb: options.color ?? COLORS.foreground },
  } as ExcelJS.Font
}

const ROW_LINE_HEIGHT = 15
const MIN_BODY_ROW_HEIGHT = 18
const MIN_COLUMN_WIDTH = 9
const MAX_COLUMN_WIDTH = 40
const WIDTH_SAMPLE_ROWS = 300

function estimateLineCount(text: string, columnWidth: number): number {
  const charsPerLine = Math.max(4, Math.floor(columnWidth))
  return text.split('\n').reduce((total, line) => {
    if (line.length === 0) return total + 1
    return total + Math.ceil(line.length / charsPerLine)
  }, 0)
}

function longestLine(text: string): number {
  return text.split('\n').reduce((max, line) => Math.max(max, line.length), 0)
}

/** Column widths sized from the header and a sample of the body values. */
function getColumnWidths(headers: string[], rows: ExcelPreviewRow[]): number[] {
  return headers.map((header, columnIndex) => {
    let widest = longestLine(header)
    const sample = Math.min(rows.length, WIDTH_SAMPLE_ROWS)
    for (let rowIndex = 0; rowIndex < sample; rowIndex++) {
      const value = rows[rowIndex]?.values[columnIndex]
      if (value == null) continue
      widest = Math.max(widest, longestLine(String(value)))
    }
    return Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, widest + 3))
  })
}

function calculateBodyRowHeight(
  values: Array<string | number>,
  columnWidths: number[],
): number {
  let maxLines = 1
  values.forEach((value, index) => {
    if (typeof value !== 'string' || value === '' || value === '—') return
    maxLines = Math.max(
      maxLines,
      estimateLineCount(value, columnWidths[index] ?? MIN_COLUMN_WIDTH),
    )
  })
  return Math.max(MIN_BODY_ROW_HEIGHT, maxLines * ROW_LINE_HEIGHT)
}

export type TransferStockReportPreviewData = {
  title: string
  subtitle: string
  dateLabel: string
  exportedRowCount: number
  fileName: string
  headers: string[]
  rows: ExcelPreviewRow[]
  filterSummaryLines: string[]
}

export type TransferStockReportExcelPackage = {
  buffer: ArrayBuffer
  fileName: string
  preview: TransferStockReportPreviewData
}

export type BuildTransferStockReportExcelPackageInput = {
  reportData: TransferStockReportExportData
  coldStorageName: string
  coldStorageAddress?: string
  generatedAt?: Date
}

export function hasTransferStockReportExportRows(
  reportData: TransferStockReportExportData,
): boolean {
  return reportData.rows.length > 0 && reportData.columns.length > 0
}

function sanitizeName(name: string): string {
  return (
    name
      .trim()
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, ' ') || 'Cold Storage'
  )
}

export function buildTransferStockReportPreviewData({
  reportData,
  coldStorageName,
  generatedAt = new Date(),
}: BuildTransferStockReportExcelPackageInput): TransferStockReportPreviewData {
  if (!hasTransferStockReportExportRows(reportData)) {
    throw new Error('No rows to export. Adjust filters or load report data.')
  }

  const headers = reportData.columns.map((column) => column.label)
  const bodyRows: ExcelPreviewRow[] = reportData.rows.map((values) => ({
    values,
  }))
  const totalsRow: ExcelPreviewRow = {
    values: reportData.totals,
    isTotalsRow: true,
    boldByColumn: reportData.totals.map(() => true),
  }

  return {
    title: sanitizeName(coldStorageName),
    subtitle: reportData.title,
    dateLabel: format(generatedAt, 'do MMM yyyy, h:mm a'),
    exportedRowCount: reportData.rowCount,
    fileName: `transfer-stock-report_${format(generatedAt, 'yyyy-MM-dd')}.xlsx`,
    headers,
    rows: [...bodyRows, totalsRow],
    filterSummaryLines:
      reportData.filterSummary.length > 0
        ? reportData.filterSummary
        : ['Filters: none applied'],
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

function styleHeaderCells(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.fill = FILLS.header
    cell.border = HEADER_BORDER
    cell.font = font({ bold: true, color: COLORS.primary })
    cell.alignment = ALIGN_CELL
  })
}

export async function buildTransferStockReportExcelPackage(
  input: BuildTransferStockReportExcelPackageInput,
): Promise<TransferStockReportExcelPackage> {
  const generatedAt = input.generatedAt ?? new Date()
  const preview = buildTransferStockReportPreviewData({ ...input, generatedAt })

  const ExcelJSModule = (await import('exceljs')).default
  const { headers } = preview
  const columnCount = headers.length
  const columnWidths = getColumnWidths(headers, preview.rows)
  const lastCol = columnLetter(columnCount)

  const workbook = new ExcelJSModule.Workbook()
  workbook.creator = preview.title
  workbook.company = COLDOP_BRANDING.name
  workbook.created = generatedAt

  const worksheet = workbook.addWorksheet('Stock Transferes', {
    views: [{ showGridLines: false }],
  })

  const mergedRow = (
    rowNumber: number,
    height: number,
    set: (cell: ExcelJS.Cell) => void,
  ) => {
    worksheet.mergeCells(`A${rowNumber}:${lastCol}${rowNumber}`)
    const row = worksheet.getRow(rowNumber)
    row.height = height
    const cell = row.getCell(1)
    set(cell)
    cell.alignment = ALIGN_LEFT
    return cell
  }

  mergedRow(1, 28, (cell) => {
    cell.value = preview.title
    cell.font = font({ bold: true, size: 16, color: COLORS.primary })
  })
  mergedRow(2, 22, (cell) => {
    cell.value = preview.subtitle
    cell.font = font({ bold: true, size: 13, color: COLORS.primary })
  })
  mergedRow(3, 18, (cell) => {
    cell.value = [
      `Generated: ${preview.dateLabel}`,
      `${preview.exportedRowCount.toLocaleString('en-IN')} ${
        preview.exportedRowCount === 1 ? 'stock transfer' : 'stock transfers'
      }`,
    ].join('  |  ')
    cell.font = font({ color: COLORS.mutedForeground })
  })
  const filterCell = mergedRow(
    4,
    Math.max(18, preview.filterSummaryLines.length > 3 ? 48 : 34),
    (cell) => {
      cell.value = preview.filterSummaryLines.join('  |  ')
      cell.font = font({ color: COLORS.mutedForeground })
    },
  )
  filterCell.alignment = ALIGN_FILTER_LEFT
  mergedRow(5, 16, (cell) => {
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
  })
  worksheet.getRow(6).height = 8

  const headerRow = worksheet.addRow(headers)
  headerRow.height = 24
  styleHeaderCells(headerRow)
  const headerRowNumber = headerRow.number

  for (const dataRow of preview.rows) {
    const excelRow = worksheet.addRow(dataRow.values)
    excelRow.height = dataRow.isTotalsRow
      ? 22
      : calculateBodyRowHeight(dataRow.values, columnWidths)

    for (let col = 1; col <= columnCount; col++) {
      const cell = excelRow.getCell(col)
      const value = dataRow.values[col - 1]
      cell.border = dataRow.isTotalsRow ? TOTAL_BORDER : THIN_BORDER
      cell.alignment = ALIGN_CELL
      if (dataRow.isTotalsRow) {
        cell.fill = FILLS.total
        cell.font = font({ bold: true, color: COLORS.primary })
      } else {
        cell.font = font()
      }
      if (typeof value === 'number') cell.numFmt = EXPORT_INTEGER_NUM_FMT
    }
  }

  worksheet.columns = headers.map((header, index) => ({
    key: `${index}:${header}`,
    width: columnWidths[index],
  }))
  worksheet.views = [
    { showGridLines: false, state: 'frozen', ySplit: headerRowNumber },
  ]
  worksheet.autoFilter = {
    from: { row: headerRowNumber, column: 1 },
    to: { row: headerRowNumber + preview.rows.length - 1, column: columnCount },
  }

  worksheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: `${headerRowNumber}:${headerRowNumber}`,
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
  return { buffer, fileName: preview.fileName, preview }
}

export async function exportTransferStockReportExcel(
  input: BuildTransferStockReportExcelPackageInput,
): Promise<TransferStockReportExcelPackage> {
  const pkg = await buildTransferStockReportExcelPackage(input)
  const { downloadBlob } = await import('@/lib/download-blob')
  const blob = new Blob([new Uint8Array(pkg.buffer)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  downloadBlob(blob, pkg.fileName)
  return pkg
}
