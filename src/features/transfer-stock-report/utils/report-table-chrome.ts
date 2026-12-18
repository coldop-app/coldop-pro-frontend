import { cn } from '@/lib/utils'
import {
  getColumnAlign,
  stickyFooterCellClassName,
  TABLE_GRID_CLASS,
} from '@/lib/table/table-chrome'

export type TransferStockReportColumnMeta = {
  align?: 'left' | 'right'
  columnWidth?: string
  emphasize?: boolean
  filterLabel?: string
  filterValueFormatter?: (value: unknown) => string
  groupStart?: boolean
  mono?: boolean
  numeric?: boolean
  wrap?: boolean
}

export { TABLE_GRID_CLASS }

/** Fixed-layout cells for transfer-stock-report `table-fixed` + colgroup. */
export const FIXED_CELL_CLASS = cn(
  'max-w-0 min-w-0 !whitespace-normal break-words [overflow-wrap:anywhere]',
)

export const transferStockReportFooterCellClassName = stickyFooterCellClassName

export { getColumnAlign }

export function getHeadClassName(
  meta: TransferStockReportColumnMeta | undefined,
  isHeaderScrolled: boolean,
) {
  const align = getColumnAlign(meta)

  return cn(
    FIXED_CELL_CLASS,
    'h-11 px-3 py-2 align-middle text-sm font-semibold transition-[background-color,color] duration-200',
    isHeaderScrolled
      ? 'bg-muted/60 text-foreground backdrop-blur-sm supports-[backdrop-filter]:bg-muted/55'
      : 'bg-secondary text-secondary-foreground',
    meta?.groupStart === true && 'border-l-2 border-l-border/70',
    meta?.numeric === true && 'tabular-nums',
    align === 'right' && 'text-right',
  )
}

export function getCellClassName(meta: TransferStockReportColumnMeta | undefined) {
  const align = getColumnAlign(meta)

  return cn(
    FIXED_CELL_CLASS,
    'px-3 py-3 align-top text-sm leading-relaxed text-foreground',
    meta?.groupStart === true && 'border-l-2 border-l-border/55',
    meta?.numeric === true && 'tabular-nums font-medium',
    meta?.mono === true && 'font-mono',
    meta?.emphasize === true && 'font-medium',
    align === 'right' && 'text-right',
  )
}

export function getFooterClassName(meta: TransferStockReportColumnMeta | undefined) {
  const align = getColumnAlign(meta)

  return cn(
    FIXED_CELL_CLASS,
    transferStockReportFooterCellClassName,
    meta?.groupStart === true && 'border-l-2 border-l-border/55',
    meta?.numeric === true && 'tabular-nums',
    align === 'right' && 'text-right',
  )
}
