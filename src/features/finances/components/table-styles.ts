import { cn } from '@/lib/utils'

export const TABLE_GRID_CLASS = cn(
  'border-collapse',
  '[&_th]:border-b [&_td]:border-b',
  '[&_th]:border-border/60 [&_td]:border-border/50',
)

export const headClassName =
  'bg-muted/50 text-foreground h-11 px-3 py-2 text-left align-middle text-sm font-semibold whitespace-nowrap'

export const cellClassName = 'px-3 py-3 align-middle text-sm leading-normal whitespace-nowrap'
