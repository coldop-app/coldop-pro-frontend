import { cn } from '@/lib/utils'

/** Shared column meta for sticky grid tables (content-width layout). */
export type TableColumnMeta = {
  align?: 'left' | 'right'
  compact?: boolean
  emphasize?: boolean
  groupStart?: boolean
  groupable?: boolean
  mono?: boolean
  numeric?: boolean
  wrap?: boolean
}

export const TABLE_GRID_CLASS = cn(
  'border-collapse',
  '[&_th]:border-b [&_th]:border-r [&_td]:border-b [&_td]:border-r',
  '[&_th]:border-border/50 [&_td]:border-border/35',
  '[&_th:first-child]:border-l [&_td:first-child]:border-l',
  '[&_thead_th]:border-t [&_thead_th]:border-b-2 [&_thead_th]:border-b-border/60',
  '[&_th:last-child]:border-r-0 [&_td:last-child]:border-r-0',
)

/** Scroll shell so sticky thead/tfoot work past the Table primitive's overflow wrapper. */
export const STICKY_TABLE_SCROLL_CLASS = cn(
  'max-h-[min(70vh,42rem)] overflow-auto',
  '**:data-[slot=table-container]:overflow-visible',
)

export const stickyFooterCellClassName = cn(
  'bg-muted/70 px-3 py-3 align-middle text-sm backdrop-blur-sm',
  'supports-[backdrop-filter]:bg-muted/60',
)

/** Opening balance row accent (stock ledger / people-report). */
export const OPENING_BALANCE_ROW_CLASS = cn(
  'border-0 font-semibold',
  'bg-primary/5 hover:bg-primary/5',
  'shadow-[inset_3px_0_0_0] shadow-primary/70',
)

/** Closing balance / incoming totals footer accent. */
export const CLOSING_BALANCE_ROW_CLASS = cn(
  'border-0 font-semibold hover:bg-transparent',
  'bg-primary/5',
  'shadow-[inset_3px_0_0_0] shadow-primary/70',
)

export const INCOMING_TOTAL_ROW_CLASS = CLOSING_BALANCE_ROW_CLASS

export function getColumnAlign(
  meta: TableColumnMeta | undefined,
): 'left' | 'right' {
  return meta?.align ?? 'left'
}

export function getHeadClassName(
  meta: TableColumnMeta | undefined,
  isHeaderScrolled: boolean,
) {
  const align = getColumnAlign(meta)

  return cn(
    'h-11 px-3 py-2 align-middle text-sm font-semibold transition-[background-color,color] duration-200',
    isHeaderScrolled
      ? 'bg-muted/60 text-foreground backdrop-blur-sm supports-[backdrop-filter]:bg-muted/55'
      : 'bg-secondary text-secondary-foreground',
    meta?.numeric === true && 'tabular-nums',
    meta?.wrap === true
      ? 'min-w-[14rem] !whitespace-normal'
      : meta?.groupable === true
        ? 'min-w-[12rem] max-w-[20rem] whitespace-nowrap'
        : meta?.compact === true
          ? 'w-[1%] max-w-[9rem] whitespace-nowrap'
          : 'whitespace-nowrap',
    meta?.groupStart === true && 'border-l-2 border-l-border/60',
    align === 'right' && 'text-right',
  )
}

export function getCellClassName(meta: TableColumnMeta | undefined) {
  const align = getColumnAlign(meta)

  return cn(
    'px-3 py-3 align-top text-sm leading-normal text-foreground',
    meta?.numeric === true && 'tabular-nums font-medium',
    meta?.mono === true && 'font-mono',
    meta?.emphasize === true && 'font-medium',
    meta?.wrap === true
      ? 'min-w-[14rem] max-w-[22rem] !whitespace-normal break-words leading-relaxed [overflow-wrap:anywhere]'
      : meta?.groupable === true
        ? 'min-w-[12rem] max-w-[20rem] whitespace-nowrap'
        : meta?.compact === true
          ? 'w-[1%] max-w-[9rem] whitespace-nowrap'
          : 'whitespace-nowrap',
    meta?.groupStart === true && 'border-l-2 border-l-border/60',
    align === 'right' && 'text-right',
  )
}

export function getFooterClassName(meta: TableColumnMeta | undefined) {
  const align = getColumnAlign(meta)

  return cn(
    'px-3 py-2.5 align-middle text-sm font-semibold text-foreground',
    meta?.numeric === true && 'tabular-nums',
    meta?.mono === true && 'font-mono',
    meta?.groupStart === true && 'border-l-2 border-l-border/60',
    align === 'right' && 'text-right',
  )
}
