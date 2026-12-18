import { ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ListPaginationFooter } from '@/features/finances/components/list-pagination-footer'
import { groupLedgerStatementEntriesByDate } from '@/features/finances/components/reports/ledger-statement-aggregations'
import { PAGE_SIZE_OPTIONS, usePagination } from '@/features/finances/hooks/use-pagination'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatAmount, formatBalance } from '@/features/finances/shared/format-currency'
import type { LedgerStatementEntry, LedgerStatementReport } from '@/features/finances/types'
import { cn } from '@/lib/utils'

type LedgerStatementTableProps = {
  statement: LedgerStatementReport
  groupByDate?: boolean
}

function amountOrBlank(amount: number) {
  return amount ? formatAmount(amount) : ''
}

function balanceText(amount: number, side: LedgerStatementEntry['runningBalanceSide']) {
  return formatBalance(amount, side, formatAmount)
}

export function LedgerStatementTable({ statement, groupByDate = true }: LedgerStatementTableProps) {
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({})

  const dateGroups = useMemo(
    () => groupLedgerStatementEntriesByDate(statement.entries),
    [statement.entries],
  )
  const entries = statement.entries
  const pagination = usePagination(entries, `${statement.ledger.id}|${statement.from}|${statement.to}`)
  const hasOpening = statement.openingBalance !== 0

  function toggleDate(dateKey: string) {
    setCollapsedDates((current) => ({ ...current, [dateKey]: !current[dateKey] }))
  }

  return (
    <div className="border-border relative w-full overflow-hidden rounded-lg border">
      <div className="overflow-auto">
        <Table className="w-full min-w-2xl text-sm">
          <TableHeader className="border-border bg-muted/50 border-b">
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-muted-foreground h-10 px-3 font-medium">
                Date
              </TableHead>
              <TableHead className="text-muted-foreground h-10 px-3 font-medium">
                Voucher No.
              </TableHead>
              <TableHead className="text-muted-foreground h-10 px-3 font-medium">
                Particulars
              </TableHead>
              <TableHead className="text-muted-foreground h-10 px-3 text-right font-medium">
                Debit
              </TableHead>
              <TableHead className="text-muted-foreground h-10 px-3 text-right font-medium">
                Credit
              </TableHead>
              <TableHead className="text-muted-foreground h-10 px-3 text-right font-medium">
                Balance
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {hasOpening ? (
              <TableRow className="border-border hover:bg-muted/50 border-b">
                <TableCell className="px-3 py-2.5 tabular-nums">
                  {formatDateKey(statement.from)}
                </TableCell>
                <TableCell className="px-3 py-2.5 font-mono">OB</TableCell>
                <TableCell className="px-3 py-2.5 font-medium">Opening Balance</TableCell>
                <TableCell className="px-3 py-2.5 text-right tabular-nums">
                  {statement.openingBalanceSide === 'debit'
                    ? formatAmount(statement.openingBalance)
                    : ''}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-right tabular-nums">
                  {statement.openingBalanceSide === 'credit'
                    ? formatAmount(statement.openingBalance)
                    : ''}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-right font-medium tabular-nums">
                  {balanceText(statement.openingBalance, statement.openingBalanceSide)}
                </TableCell>
              </TableRow>
            ) : null}

            {entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground h-24 text-center">
                  No transactions in this period
                </TableCell>
              </TableRow>
            ) : groupByDate ? (
              dateGroups.map((group) => {
                const expanded = !collapsedDates[group.dateKey]
                return (
                  <DateGroupRows
                    key={group.dateKey}
                    dateKey={group.dateKey}
                    entries={group.entries}
                    debit={group.debit}
                    credit={group.credit}
                    balance={balanceText(group.balance, group.balanceSide)}
                    expanded={expanded}
                    onToggle={() => toggleDate(group.dateKey)}
                  />
                )
              })
            ) : (
              pagination.pageRows.map((entry) => (
                <EntryRow key={entry.id} entry={entry} showDate />
              ))
            )}
          </TableBody>
          {entries.length > 0 ? (
            <TableFooter>
              <TableRow className="border-border bg-muted/50 hover:bg-muted/50 border-t-2 font-medium">
                <TableCell colSpan={3} className="px-3 py-2.5 font-medium">
                  Period total
                </TableCell>
                <TableCell className="px-3 py-2.5 text-right font-medium tabular-nums">
                  {formatAmount(statement.totalDebit)}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-right font-medium tabular-nums">
                  {formatAmount(statement.totalCredit)}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-right font-semibold tabular-nums">
                  {balanceText(statement.closingBalance, statement.closingBalanceSide)}
                </TableCell>
              </TableRow>
            </TableFooter>
          ) : null}
        </Table>
      </div>

      {!groupByDate && entries.length > 0 ? (
        <ListPaginationFooter
          rangeStart={pagination.rangeStart}
          rangeEnd={pagination.rangeEnd}
          totalItems={entries.length}
          itemLabel="entries"
          currentPage={pagination.currentPage}
          totalPages={pagination.pageCount}
          pageSize={pagination.pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={pagination.setPageSize}
          onPreviousPage={pagination.previousPage}
          onNextPage={pagination.nextPage}
          isPreviousDisabled={pagination.isPreviousDisabled}
          isNextDisabled={pagination.isNextDisabled}
        />
      ) : null}
    </div>
  )
}

function DateGroupRows({
  dateKey,
  entries,
  debit,
  credit,
  balance,
  expanded,
  onToggle,
}: {
  dateKey: string
  entries: LedgerStatementEntry[]
  debit: number
  credit: number
  balance: string
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <>
      <TableRow className="border-border bg-muted/50 hover:bg-muted/50 border-b font-medium">
        <TableCell className="px-3 py-2.5" colSpan={3}>
          <button
            type="button"
            className="text-foreground flex w-full min-w-0 items-center gap-1.5 text-left font-medium"
            onClick={onToggle}
            aria-expanded={expanded}
          >
            <ChevronRight
              className={cn(
                'text-muted-foreground size-4 shrink-0 transition-transform',
                expanded && 'rotate-90',
              )}
              aria-hidden
            />
            <span className="min-w-0 flex-1">{formatDateKey(dateKey)}</span>
            <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
              ({entries.length})
            </span>
          </button>
        </TableCell>
        <TableCell className="px-3 py-2.5 text-right tabular-nums">{amountOrBlank(debit)}</TableCell>
        <TableCell className="px-3 py-2.5 text-right tabular-nums">{amountOrBlank(credit)}</TableCell>
        <TableCell className="px-3 py-2.5 text-right tabular-nums">{balance}</TableCell>
      </TableRow>
      {expanded
        ? entries.map((entry) => <EntryRow key={entry.id} entry={entry} showDate={false} />)
        : null}
    </>
  )
}

function EntryRow({ entry, showDate }: { entry: LedgerStatementEntry; showDate: boolean }) {
  const isDebit = entry.side === 'debit'
  const particulars = `${isDebit ? 'To' : 'By'} ${entry.counterpartyName ?? '—'}`

  return (
    <TableRow
      className={cn(
        'border-border hover:bg-muted/50 border-b',
        !showDate && 'bg-muted/10',
      )}
    >
      <TableCell className="px-3 py-2.5 tabular-nums">
        {showDate ? formatDateKey(entry.date) : ''}
      </TableCell>
      <TableCell className="px-3 py-2.5 font-mono">{entry.voucherNumber}</TableCell>
      <TableCell className="max-w-80 px-3 py-2.5 whitespace-normal">
        <span className="block">{particulars}</span>
        {entry.narration ? (
          <span className="text-muted-foreground block text-xs">{entry.narration}</span>
        ) : null}
      </TableCell>
      <TableCell className="px-3 py-2.5 text-right tabular-nums">
        {isDebit ? formatAmount(entry.amount) : ''}
      </TableCell>
      <TableCell className="px-3 py-2.5 text-right tabular-nums">
        {isDebit ? '' : formatAmount(entry.amount)}
      </TableCell>
      <TableCell className="px-3 py-2.5 text-right tabular-nums">
        {balanceText(entry.runningBalance, entry.runningBalanceSide)}
      </TableCell>
    </TableRow>
  )
}
