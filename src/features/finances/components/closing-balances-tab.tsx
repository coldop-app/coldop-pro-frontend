import { motion } from 'motion/react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BalanceSheetSummary } from '@/features/finances/components/reports/balance-sheet-summary'
import { ReportStateCard } from '@/features/finances/components/reports/report-state-card'
import {
  TypeSectionTable,
  type SectionAdjustment,
} from '@/features/finances/components/reports/type-section-table'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import { useClosingBalances } from '@/features/finances/hooks/use-reports'
import { LEDGER_TYPES } from '@/features/finances/shared/constants'
import { formatDateRange } from '@/features/finances/shared/date-keys'

export function ClosingBalancesTab() {
  const { organizationId, period } = useFinancesContext()
  const { data: report } = useClosingBalances(organizationId, period)

  const hasAnyGroups = LEDGER_TYPES.some((type) => report.groupedByType[type].length > 0)
  const showEmpty = !hasAnyGroups && report.netProfitLoss === 0

  // Liabilities carry equity: cumulative P&L and any opening-balance difference sit on that side.
  const liabilityAdjustments: SectionAdjustment[] = [
    ...(report.netProfitLoss !== 0
      ? [
          {
            label: report.netProfitLoss > 0 ? 'Net Profit' : 'Net Loss',
            amount: report.netProfitLoss,
          },
        ]
      : []),
    ...(report.openingBalanceDifference !== 0
      ? [
          {
            label: 'Difference in opening balances',
            amount: report.openingBalanceDifference,
          },
        ]
      : []),
  ]

  return (
    <motion.div
      key={period}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col gap-4 sm:gap-6"
    >
      {showEmpty ? (
        <ReportStateCard
          variant="empty"
          title="No ledger balances"
          message="No ledger balances for this period. Posted vouchers in range will appear here."
        />
      ) : (
        <>
          <Card className="overflow-hidden">
            <CardHeader className="border-border border-b px-3 pb-3 sm:px-6 sm:pb-4">
              <CardTitle className="font-heading text-lg font-semibold tracking-tight sm:text-xl">
                Closing Balances Report
              </CardTitle>
              <p className="text-muted-foreground text-sm">
                Closing balances of all ledgers that form the basis of financial statements.
                <span className="mt-1 block tabular-nums">
                  {formatDateRange(report.from, report.to)}
                </span>
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 overflow-x-auto p-3 sm:gap-6 sm:p-4 md:p-6">
              {LEDGER_TYPES.map((type) => {
                const groups = report.groupedByType[type]
                const isLiability = type === 'Liability'
                const adjustments = isLiability ? liabilityAdjustments : []
                if (groups.length === 0 && adjustments.length === 0) return null

                const displayTotal = isLiability
                  ? report.totalLiabilitiesAndEquity
                  : groups.reduce((paise, group) => paise + Math.round(group.total * 100), 0) / 100

                return (
                  <TypeSectionTable
                    key={type}
                    type={type}
                    title={isLiability ? 'Liabilities & Equity' : type}
                    groups={groups}
                    displayTotal={displayTotal}
                    adjustments={adjustments}
                    period={period}
                  />
                )
              })}
            </CardContent>
          </Card>

          <BalanceSheetSummary
            totalAssets={report.totalAssets}
            totalLiabilitiesAndEquity={report.totalLiabilitiesAndEquity}
            isBalanced={report.isBalanced}
            openingBalanceDifference={report.openingBalanceDifference}
          />
        </>
      )}
    </motion.div>
  )
}
