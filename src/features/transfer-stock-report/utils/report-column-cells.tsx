import { getSizeLocationLineTexts } from '@/features/transfer-stock-report/utils/report-cell-text'
import {
  formatBags,
  getRowIndex,
  type TransferStockReportIndex,
  type TransferStockReportRow,
} from '@/features/transfer-stock-report/utils/report-helpers'

export function AggregatedSumCell({ value }: { value: unknown }) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return <span className="text-muted-foreground">—</span>
  }
  return <span className="tabular-nums font-medium">{formatBags(numeric)}</span>
}

export function BlankAwareText({ value }: { value: string | null | undefined }) {
  const text = value?.trim()
  return text ? <>{text}</> : <span className="text-muted-foreground">—</span>
}

export function SizeCell({
  row,
  size,
  index,
  showLocation,
}: {
  row: TransferStockReportRow
  size: string
  index: TransferStockReportIndex
  showLocation: boolean
}) {
  const rowIndex = getRowIndex(index, row)
  const quantity = rowIndex.sizeTotals.get(size) ?? 0
  if (quantity <= 0) {
    return <span className="text-muted-foreground">—</span>
  }

  const lines = showLocation ? (rowIndex.sizeLocations.get(size) ?? []) : []
  const detailLines = lines.filter(
    (line) => getSizeLocationLineTexts(line).length > 0,
  )
  if (detailLines.length === 0) {
    return <span className="tabular-nums font-medium">{formatBags(quantity)}</span>
  }

  return (
    <div className="space-y-0.5">
      <span className="tabular-nums font-medium">{formatBags(quantity)}</span>
      {detailLines.map((line) => (
        <div
          key={`${line.locationLabel}-${line.sourceGatePassNumber ?? ''}`}
          className="text-muted-foreground text-[11px] leading-tight"
        >
          {getSizeLocationLineTexts(line).map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      ))}
    </div>
  )
}
