import { format } from 'date-fns'
import type { TransferStockReportPreviewData } from '@/features/transfer-stock-report/utils/export-transfer-stock-report-excel'
import { EXCEL_PREVIEW_MAX_ROWS } from '@/lib/excel-preview-tab'
import type { ExcelPreviewRow } from '@/lib/excel-preview-tab'
import { COLDOP_BRANDING, EXPORT_THEME_CSS } from '@/lib/export-report-theme'

export const TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_MESSAGE =
  'coldop-transfer-stock-report-download-excel' as const

export const TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_DONE_MESSAGE =
  'coldop-transfer-stock-report-download-excel-done' as const

export type PreviewTransferStockReportOptions = {
  preview: TransferStockReportPreviewData
  coldStorageName: string
  reportTitle?: string
  generatedAt?: Date
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function formatCellValue(value: string | number | undefined): string {
  if (value == null || value === '') return ''
  if (typeof value === 'number') return value.toLocaleString('en-IN')
  return String(value)
}

function buildPreviewStyles(): string {
  const theme = EXPORT_THEME_CSS

  return `
    :root {
      color-scheme: light;
      --primary: ${theme.primary};
      --foreground: ${theme.foreground};
      --muted: ${theme.mutedForeground};
      --border: ${theme.border};
      --muted-fill: ${theme.mutedFill};
      --primary-soft: ${theme.primarySoftFill};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 1.5rem;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      font-size: 14px;
      line-height: 1.5;
      color: var(--foreground);
      background: ${theme.background};
    }
    .report-header { margin-bottom: 1rem; }
    .report-header h1 {
      margin: 0 0 0.25rem;
      font-family: Outfit, Inter, sans-serif;
      font-size: 1.5rem;
      font-weight: 600;
      color: var(--primary);
      letter-spacing: -0.02em;
    }
    .report-header h2 {
      margin: 0 0 0.5rem;
      font-family: Outfit, Inter, sans-serif;
      font-size: 1.125rem;
      font-weight: 600;
      color: var(--primary);
    }
    .meta, .filters, .branding, .meta-line {
      margin: 0.25rem 0;
      color: var(--muted);
      font-size: 0.875rem;
    }
    .branding { margin-top: 0.5rem; }
    .branding strong { color: var(--primary); font-weight: 600; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
      margin: 1rem 0;
    }
    .toolbar button {
      font: inherit;
      font-size: 0.875rem;
      font-weight: 500;
      padding: 0.5rem 1rem;
      border-radius: 0.5rem;
      border: 1px solid var(--border);
      background: ${theme.background};
      color: var(--foreground);
      cursor: pointer;
    }
    .toolbar button.primary {
      background: var(--primary);
      border-color: var(--primary);
      color: ${theme.primaryForeground};
    }
    .toolbar button:hover:not(:disabled) { opacity: 0.92; }
    .toolbar button:disabled { opacity: 0.7; cursor: not-allowed; }
    .table-wrap {
      overflow: auto;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
    thead th {
      position: sticky;
      top: 0;
      z-index: 1;
      padding: 0.625rem 0.75rem;
      text-align: center;
      vertical-align: middle;
      font-weight: 600;
      color: var(--primary);
      background: var(--muted-fill);
      border-bottom: 2px solid var(--border);
      white-space: nowrap;
    }
    tbody td {
      padding: 0.5rem 0.75rem;
      border-bottom: 1px solid var(--border);
      text-align: center;
      vertical-align: middle;
      white-space: pre-line;
    }
    tbody td.numeric { font-weight: 500; }
    tbody td.empty { color: var(--muted); }
    tbody tr.total-row td {
      font-weight: 600;
      color: var(--primary);
      background: var(--primary-soft);
      border-top: 2px solid var(--border);
    }
    @media print {
      body { padding: 0.5rem; }
      .toolbar { display: none; }
      thead th { position: static; }
    }
  `
}

function renderBodyRows(rows: ExcelPreviewRow[]): string {
  return rows
    .map((row) => {
      const rowClass = row.isTotalsRow ? 'total-row' : ''
      const cells = row.values
        .map((value) => {
          const formatted = formatCellValue(value)
          const cellHtml = escapeHtml(formatted).replaceAll('\n', '<br />')
          const classNames = [
            typeof value === 'number' ? 'numeric' : '',
            value === '' || value === '—' ? 'empty' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return `<td class="${classNames}">${cellHtml}</td>`
        })
        .join('')
      return `<tr class="${rowClass}">${cells}</tr>`
    })
    .join('')
}

export function buildTransferStockReportPreviewHtml({
  preview,
  coldStorageName,
  reportTitle = 'Transfer stock report',
  generatedAt = new Date(),
}: PreviewTransferStockReportOptions): string {
  const metadataText = [
    `Generated: ${format(generatedAt, 'do MMM yyyy, h:mm a')}`,
    `${preview.exportedRowCount.toLocaleString('en-IN')} ${
      preview.exportedRowCount === 1 ? 'stock transfer' : 'stock transfers'
    }`,
  ].join('  |  ')

  const filterText =
    preview.filterSummaryLines.length > 0
      ? preview.filterSummaryLines.join('  |  ')
      : 'Filters: none applied'

  // Keep the totals row (always last) even when the body is truncated.
  const totalsRow = preview.rows[preview.rows.length - 1]
  const bodyRows = preview.rows.filter((row) => !row.isTotalsRow)
  const truncated = bodyRows.length > EXCEL_PREVIEW_MAX_ROWS
  const rowsForPreview = [
    ...(truncated ? bodyRows.slice(0, EXCEL_PREVIEW_MAX_ROWS) : bodyRows),
    ...(totalsRow?.isTotalsRow ? [totalsRow] : []),
  ]

  const truncationNotice = truncated
    ? `<p class="meta-line">Showing first ${EXCEL_PREVIEW_MAX_ROWS.toLocaleString('en-IN')} of ${bodyRows.length.toLocaleString('en-IN')} stock transfers. Totals cover every row. Download the Excel file for the full report.</p>`
    : ''

  const headerCells = preview.headers
    .map((header) => `<th>${escapeHtml(header)}</th>`)
    .join('')

  const pageTitle = escapeHtml(`${reportTitle} — ${coldStorageName}`)

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${pageTitle}</title>
    <style>${buildPreviewStyles()}</style>
  </head>
  <body>
    <header class="report-header">
      <h1>${escapeHtml(coldStorageName)}</h1>
      <h2>${escapeHtml(reportTitle)}</h2>
      <p class="meta">${escapeHtml(metadataText)}</p>
      <p class="filters">${escapeHtml(filterText)}</p>
      <p class="branding">${escapeHtml(COLDOP_BRANDING.label)}<strong>${escapeHtml(COLDOP_BRANDING.name)}</strong></p>
    </header>
    <div class="toolbar">
      <button
        type="button"
        id="download-excel-btn"
        class="primary"
        onclick="downloadTransferStockReportExcel()"
      >
        Download Excel
      </button>
    </div>
    <script>
      (function () {
        var DOWNLOAD_TYPE = ${JSON.stringify(TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_MESSAGE)};
        var DONE_TYPE = ${JSON.stringify(TRANSFER_STOCK_REPORT_DOWNLOAD_EXCEL_DONE_MESSAGE)};

        function setDownloadButtonState(isLoading) {
          var button = document.getElementById("download-excel-btn");
          if (!button) return;
          button.disabled = isLoading;
          button.textContent = isLoading ? "Downloading…" : "Download Excel";
        }

        window.downloadTransferStockReportExcel = function () {
          if (!window.opener) {
            alert("Return to the report page to download Excel.");
            return;
          }
          setDownloadButtonState(true);
          window.opener.postMessage(
            { type: DOWNLOAD_TYPE },
            window.location.origin,
          );
        };

        window.addEventListener("message", function (event) {
          if (event.origin !== window.location.origin) return;
          if (!event.data || event.data.type !== DONE_TYPE) return;
          setDownloadButtonState(false);
        });
      })();
    </script>
    ${truncationNotice}
    <div class="table-wrap">
      <table>
        <thead><tr>${headerCells}</tr></thead>
        <tbody>${renderBodyRows(rowsForPreview)}</tbody>
      </table>
    </div>
  </body>
</html>`
}

export function openTransferStockReportPreview(
  options: PreviewTransferStockReportOptions,
): Window {
  const html = buildTransferStockReportPreviewHtml(options)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const previewWindow = window.open(url, '_blank')

  if (!previewWindow) {
    URL.revokeObjectURL(url)
    throw new Error(
      'Pop-up blocked. Allow pop-ups for this site to preview the report.',
    )
  }

  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return previewWindow
}
