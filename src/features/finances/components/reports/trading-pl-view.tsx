import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
import { formatDateRange } from '@/features/finances/shared/date-keys'
import { formatAmount, formatInr } from '@/features/finances/shared/format-currency'
import type { TradingPlReport, TradingPlRow } from '@/features/finances/types'
import { cn } from '@/lib/utils'

type TradingPlViewProps = {
  report: TradingPlReport
  period: FinancesPeriod
}

const dividerClass = 'border-border border-l border-dashed'

function ParticularCell({ row, period }: { row?: TradingPlRow; period: FinancesPeriod }) {
  return (
    <TableCell
      className={cn(
        'px-3 py-2.5',
        row?.highlight ? 'text-foreground font-medium' : 'text-muted-foreground',
      )}
    >
      {row?.ledgerId ? (
        <LedgerStatementLink
          ledgerId={row.ledgerId}
          period={period}
          className="text-primary hover:underline"
        >
          {row.label}
        </LedgerStatementLink>
      ) : (
        (row?.label ?? '\u00A0')
      )}
    </TableCell>
  )
}

function AmountCell({ row, className }: { row?: TradingPlRow; className?: string }) {
  return (
    <TableCell
      className={cn(
        'px-3 py-2.5 text-right tabular-nums',
        row?.highlight && (row.isProfit ? 'text-primary font-medium' : 'text-destructive font-medium'),
        className,
      )}
    >
      {row ? formatAmount(row.amount) : '\u00A0'}
    </TableCell>
  )
}

function SectionRows({
  title,
  debitRows,
  creditRows,
  total,
  period,
}: {
  title: string
  debitRows: TradingPlRow[]
  creditRows: TradingPlRow[]
  total: number
  period: FinancesPeriod
}) {
  const maxRows = Math.max(debitRows.length, creditRows.length)

  return (
    <>
      <TableRow className="border-border bg-muted/50 hover:bg-muted/50 border-y-2">
        <TableCell colSpan={4} className="py-2 text-center font-medium">
          {title}
        </TableCell>
      </TableRow>

      {maxRows === 0 ? (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4} className="text-muted-foreground px-3 py-3 text-center text-sm">
            No entries in this period
          </TableCell>
        </TableRow>
      ) : (
        Array.from({ length: maxRows }).map((_, index) => {
          const debit = debitRows[index]
          const credit = creditRows[index]
          return (
            <TableRow
              key={`${title}-${debit?.label ?? ''}-${credit?.label ?? ''}-${index}`}
              className="border-border hover:bg-muted/50 border-b"
            >
              <ParticularCell row={debit} period={period} />
              <AmountCell row={debit} className={dividerClass} />
              <ParticularCell row={credit} period={period} />
              <AmountCell row={credit} />
            </TableRow>
          )
        })
      )}

      <TableRow className="border-border bg-muted/50 hover:bg-muted/50 border-t-2 font-medium">
        <TableCell className="px-3 py-3">Total</TableCell>
        <TableCell className={cn(dividerClass, 'px-3 py-3 text-right tabular-nums')}>
          {formatAmount(total)}
        </TableCell>
        <TableCell className="px-3 py-3">Total</TableCell>
        <TableCell className="px-3 py-3 text-right tabular-nums">{formatAmount(total)}</TableCell>
      </TableRow>
    </>
  )
}

function ResultChip({
  profitLabel,
  lossLabel,
  amount,
}: {
  profitLabel: string
  lossLabel: string
  amount: number
}) {
  const isLoss = amount < 0
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-1 text-xs font-medium tabular-nums sm:text-sm',
        isLoss ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary',
      )}
    >
      {isLoss ? lossLabel : profitLabel}: {formatInr(Math.abs(amount))}
    </span>
  )
}

export function TradingPlView({ report, period }: TradingPlViewProps) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-border border-b px-3 pb-3 sm:px-6 sm:pb-4">
        <CardTitle className="font-heading text-lg font-semibold tracking-tight sm:text-xl">
          Trading A/c and Profit & Loss A/c
        </CardTitle>
        <p className="text-muted-foreground text-sm tabular-nums">
          {formatDateRange(report.from, report.to)}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <ResultChip profitLabel="Gross Profit" lossLabel="Gross Loss" amount={report.grossProfit} />
          <ResultChip profitLabel="Net Profit" lossLabel="Net Loss" amount={report.netProfitLoss} />
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto p-0">
        <div className="relative w-full min-w-xl overflow-auto">
          <Table className="w-full text-sm">
            <TableHeader className="border-border bg-muted/50 border-b">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-muted-foreground h-10 px-3 font-medium">
                  Dr. Particulars
                </TableHead>
                <TableHead
                  className={cn(dividerClass, 'text-muted-foreground h-10 px-3 text-right font-medium')}
                >
                  Amount
                </TableHead>
                <TableHead className="text-muted-foreground h-10 px-3 font-medium">
                  Cr. Particulars
                </TableHead>
                <TableHead className="text-muted-foreground h-10 px-3 text-right font-medium">
                  Amount
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <SectionRows
                title="Trading Account"
                debitRows={report.tradingDebit}
                creditRows={report.tradingCredit}
                total={report.tradingTotal}
                period={period}
              />
              <SectionRows
                title="Profit & Loss Account"
                debitRows={report.pnlDebit}
                creditRows={report.pnlCredit}
                total={report.pnlTotal}
                period={period}
              />
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
