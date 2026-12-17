import type { LedgerType } from '@/features/finances/types'

export const PERIOD_FILTER_VALUES = [
  'this_month',
  'last_month',
  'this_quarter',
  'this_year',
] as const

export type PeriodFilter = (typeof PERIOD_FILTER_VALUES)[number]

export const DEFAULT_FINANCES_PERIOD: PeriodFilter = 'this_year'

export const PERIOD_LABELS: Record<PeriodFilter, string> = {
  this_month: 'This month',
  last_month: 'Last month',
  this_quarter: 'This quarter',
  this_year: 'This year',
}

export type TypeColorVariant = {
  band: string
  header: string
  total: string
}

export const TYPE_COLORS: Record<LedgerType, TypeColorVariant> = {
  Asset: {
    band: 'bg-primary text-primary-foreground',
    header: 'bg-primary/10',
    total: 'bg-primary/15',
  },
  Liability: {
    band: 'bg-destructive text-primary-foreground',
    header: 'bg-destructive/10',
    total: 'bg-destructive/15',
  },
  Income: {
    band: 'bg-secondary text-secondary-foreground',
    header: 'bg-secondary/50',
    total: 'bg-secondary/70',
  },
  Expense: {
    band: 'bg-muted-foreground text-primary-foreground',
    header: 'bg-muted/50',
    total: 'bg-muted/70',
  },
}

export const LEDGER_TYPES: LedgerType[] = ['Asset', 'Liability', 'Income', 'Expense']

/** Ledger groups a General Expense may be paid from. */
export const CASH_BANK_GROUP_KEYS = ['cash', 'bank'] as const
