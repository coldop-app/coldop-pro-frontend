import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BalanceSheetSummary } from '@/features/finances/components/reports/balance-sheet-summary'
import { TwoColumnAmountTable } from '@/features/finances/components/reports/two-column-amount-table'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { BalanceSheetReport } from '@/features/finances/types'
import { cn } from '@/lib/utils'

type BalanceSheetViewProps = {
  report: BalanceSheetReport
}

export function BalanceSheetView({ report }: BalanceSheetViewProps) {
  // The API appends a per-side "Total" row; render totals once in the aligned footer instead.
  const liabilityRows = report.liabilityRows.filter((row) => !row.isTotal)
  const assetRows = report.assetRows.filter((row) => !row.isTotal)
  const { profitAndLoss } = report

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <Card className="overflow-hidden">
        <CardHeader className="border-border border-b px-3 pb-3 sm:px-6 sm:pb-4">
          <CardTitle className="font-heading text-lg font-semibold tracking-tight sm:text-xl">
            Balance Sheet
          </CardTitle>
          <p className="text-muted-foreground text-sm tabular-nums">
            As on {formatDateKey(report.to)}
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 overflow-x-auto p-3 sm:p-4 md:p-6">
          <TwoColumnAmountTable
            leftTitle="Liabilities"
            rightTitle="Assets"
            leftRows={liabilityRows}
            rightRows={assetRows}
            leftTotal={report.totalLiabilitiesAndEquity}
            rightTotal={report.totalAssets}
          />
          <dl className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs sm:text-sm">
            <div className="flex gap-1">
              <dt>P&L brought forward:</dt>
              <dd className="text-foreground tabular-nums">
                {formatInr(profitAndLoss.broughtForward)}
              </dd>
            </div>
            <div className="flex gap-1">
              <dt>Current period:</dt>
              <dd
                className={cn(
                  'tabular-nums',
                  profitAndLoss.currentPeriod < 0 ? 'text-destructive' : 'text-foreground',
                )}
              >
                {formatInr(profitAndLoss.currentPeriod)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <BalanceSheetSummary
        totalAssets={report.totalAssets}
        totalLiabilitiesAndEquity={report.totalLiabilitiesAndEquity}
        isBalanced={report.isBalanced}
        openingBalanceDifference={report.openingBalanceDifference}
      />
    </div>
  )
}
