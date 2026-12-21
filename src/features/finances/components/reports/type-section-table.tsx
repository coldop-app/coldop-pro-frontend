import { Fragment } from 'react'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { LedgerStatementLink } from '@/features/finances/components/ledger-statement-link'
import type { FinancesPeriod } from '@/features/finances/search'
import { TYPE_COLORS } from '@/features/finances/shared/constants'
import { formatAmount } from '@/features/finances/shared/format-currency'
import type { ClosingBalanceGroup, LedgerType } from '@/features/finances/types'
import { cn } from '@/lib/utils'

export type SectionAdjustment = {
  label: string
  /** Signed: positive adds to the section total, negative reduces it. */
  amount: number
}

type TypeSectionTableProps = {
  type: LedgerType
  title?: string
  groups: ClosingBalanceGroup[]
  displayTotal: number
  adjustments?: SectionAdjustment[]
  period: FinancesPeriod
}

export function TypeSectionTable({
  type,
  title = type,
  groups,
  displayTotal,
  adjustments = [],
  period,
}: TypeSectionTableProps) {
  const colors = TYPE_COLORS[type]

  return (
    <div className="border-border overflow-hidden rounded-lg border">
      <div
        className={cn(
          'flex items-center justify-between px-4 py-3 text-sm font-medium',
          colors.band,
        )}
      >
        <span>{title}</span>
        <span className="tabular-nums">Total: {formatAmount(displayTotal)}</span>
      </div>
      <Table className="w-full text-sm">
        <TableHeader className={cn('border-border border-b', colors.header)}>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-muted-foreground h-10 px-3 font-medium">Category</TableHead>
            <TableHead className="text-muted-foreground h-10 px-3 font-medium">Sub-Type</TableHead>
            <TableHead className="text-muted-foreground h-10 px-3 text-right font-medium">
              Balance
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map((group) => (
            <Fragment key={group.groupId}>
              <TableRow className="border-border hover:bg-muted/50 border-b">
                <TableCell className="text-foreground px-3 py-2.5 font-medium">
                  {group.category}
                </TableCell>
                <TableCell className="text-muted-foreground px-3 py-2.5">{group.subType}</TableCell>
                <TableCell className="text-foreground px-3 py-2.5 text-right font-medium tabular-nums">
                  {formatAmount(group.total)}
                </TableCell>
              </TableRow>
              {group.ledgers.map((ledger) => (
                <TableRow
                  key={ledger.id}
                  className="border-border bg-muted/20 hover:bg-muted/50 border-b"
                >
                  <TableCell className="text-muted-foreground px-3 py-2 pl-8 text-sm">
                    <LedgerStatementLink
                      ledgerId={ledger.id}
                      period={period}
                      className="text-primary hover:underline"
                    >
                      {ledger.name}
                    </LedgerStatementLink>
                  </TableCell>
                  <TableCell className="px-3 py-2" />
                  <TableCell
                    className={cn(
                      'px-3 py-2 text-right text-sm tabular-nums',
                      ledger.balance < 0 ? 'text-destructive' : 'text-foreground',
                    )}
                  >
                    {formatAmount(ledger.balance)}
                  </TableCell>
                </TableRow>
              ))}
            </Fragment>
          ))}
          {adjustments.map((adjustment) => (
            <TableRow
              key={adjustment.label}
              className={cn('border-border border-t-2 font-medium', colors.total)}
            >
              <TableCell className="px-3 py-2.5" colSpan={2}>
                {adjustment.amount >= 0 ? 'Add' : 'Less'}: {adjustment.label}
              </TableCell>
              <TableCell
                className={cn(
                  'px-3 py-2.5 text-right tabular-nums',
                  adjustment.amount < 0 && 'text-destructive',
                )}
              >
                {formatAmount(Math.abs(adjustment.amount))}
              </TableCell>
            </TableRow>
          ))}
          {groups.length === 0 && adjustments.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground px-3 py-4 text-sm">
                No ledgers in this section
              </TableCell>
            </TableRow>
          ) : null}
          <TableRow className={cn('font-medium', colors.total)}>
            <TableCell className="px-3 py-2.5" colSpan={2}>
              Total {title}
            </TableCell>
            <TableCell className="px-3 py-2.5 text-right tabular-nums">
              {formatAmount(displayTotal)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
