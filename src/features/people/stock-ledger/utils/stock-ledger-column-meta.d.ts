import type { RowData } from '@tanstack/react-table'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'left' | 'right'
    compact?: boolean
    filterLabel?: string
    filterValueFormatter?: (value: unknown) => string
    groupStart?: boolean
    groupable?: boolean
    mono?: boolean
    numeric?: boolean
    wrap?: boolean
  }
}

export {}
