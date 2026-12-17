import { motion } from 'motion/react'

import { BalanceSheetView } from '@/features/finances/components/reports/balance-sheet-view'
import { ReportStateCard } from '@/features/finances/components/reports/report-state-card'
import { TradingPlView } from '@/features/finances/components/reports/trading-pl-view'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import { useBalanceSheet, useTradingPl } from '@/features/finances/hooks/use-reports'

export function FinancialStatementsTab() {
  const { organizationId, period } = useFinancesContext()
  const { data: balanceSheet } = useBalanceSheet(organizationId, period)
  const { data: tradingPl } = useTradingPl(organizationId, period)

  const looksEmpty =
    balanceSheet.totalAssets === 0 &&
    balanceSheet.totalLiabilitiesAndEquity === 0 &&
    tradingPl.tradingDebit.length === 0 &&
    tradingPl.tradingCredit.length === 0 &&
    tradingPl.pnlDebit.length === 0 &&
    tradingPl.pnlCredit.length === 0

  return (
    <motion.div
      key={period}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col gap-6"
    >
      {looksEmpty ? (
        <ReportStateCard
          variant="empty"
          title="No statement activity"
          message="No posted income, expense, or balance-sheet movements for this period."
        />
      ) : (
        <>
          <BalanceSheetView report={balanceSheet} />
          <TradingPlView report={tradingPl} period={period} />
        </>
      )}
    </motion.div>
  )
}
