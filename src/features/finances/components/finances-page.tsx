import { useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { Suspense, useEffect } from 'react'

import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { COMPANY_BOOKS_ID } from '@/features/finances/books-source'
import { ClosingBalancesTab } from '@/features/finances/components/closing-balances-tab'
import { FinancialStatementsTab } from '@/features/finances/components/financial-statements-tab'
import { LedgerTab } from '@/features/finances/components/ledger-tab'
import { ReportStateCard } from '@/features/finances/components/reports/report-state-card'
import { VoucherTab } from '@/features/finances/components/voucher-tab'
import { FinancesContext } from '@/features/finances/hooks/finances-context'
import { useEnsureCurrentFinancialYear } from '@/features/finances/hooks/use-financial-years'
import {
  balanceSheetQueryOptions,
  closingBalancesQueryOptions,
  tradingPlQueryOptions,
} from '@/features/finances/hooks/use-reports'
import type { FinancesPeriod, FinancesTab } from '@/features/finances/search'
import { PERIOD_FILTER_VALUES, PERIOD_LABELS } from '@/features/finances/shared/constants'
import { indicatorSpring } from '@/lib/motion'

const financesRouteApi = getRouteApi('/_authenticated/finances')
const companyFinancesRouteApi = getRouteApi('/_authenticated/trading/books')

const REPORT_TABS: FinancesTab[] = ['financial-statements', 'closing-balances']

const TABS = [
  { value: 'vouchers', label: 'Vouchers' },
  { value: 'ledgers', label: 'Ledgers' },
  { value: 'financial-statements', label: 'Financial Statements' },
  { value: 'closing-balances', label: 'Closing Balances' },
] as const satisfies readonly { value: FinancesTab; label: string }[]

export function FinancesPage() {
  const { organizationId } = financesRouteApi.useRouteContext()
  const { tab, period } = financesRouteApi.useSearch()
  const navigate = financesRouteApi.useNavigate()
  return (
    <FinancesWorkspace
      key={organizationId}
      organizationId={organizationId}
      tab={tab}
      period={period}
      onTabChange={(next) => {
        void navigate({ search: (current) => ({ ...current, tab: next }) })
      }}
      onPeriodChange={(next) => {
        void navigate({ search: (current) => ({ ...current, period: next }) })
      }}
    />
  )
}

export function CompanyFinancesPage() {
  const { tab, period } = companyFinancesRouteApi.useSearch()
  const navigate = companyFinancesRouteApi.useNavigate()
  return (
    <FinancesWorkspace
      key={COMPANY_BOOKS_ID}
      organizationId={COMPANY_BOOKS_ID}
      tab={tab}
      period={period}
      onTabChange={(next) => {
        void navigate({ search: (current) => ({ ...current, tab: next }) })
      }}
      onPeriodChange={(next) => {
        void navigate({ search: (current) => ({ ...current, period: next }) })
      }}
    />
  )
}

function FinancesWorkspace({
  organizationId,
  readOnly = false,
  tab,
  period,
  onTabChange,
  onPeriodChange,
}: {
  organizationId: string
  readOnly?: boolean
  tab: FinancesTab
  period: FinancesPeriod
  onTabChange: (tab: FinancesTab) => void
  onPeriodChange: (period: FinancesPeriod) => void
}) {
  const queryClient = useQueryClient()
  const { mutate: ensureCurrentFinancialYear, data: currentFinancialYear } =
    useEnsureCurrentFinancialYear(organizationId)

  useEffect(() => {
    ensureCurrentFinancialYear()
  }, [ensureCurrentFinancialYear])

  const isReportTab = REPORT_TABS.includes(tab)

  useEffect(() => {
    if (!isReportTab) return
    void queryClient.prefetchQuery(closingBalancesQueryOptions(organizationId, period))
    void queryClient.prefetchQuery(balanceSheetQueryOptions(organizationId, period))
    void queryClient.prefetchQuery(tradingPlQueryOptions(organizationId, period))
  }, [isReportTab, organizationId, period, queryClient])

  const fyLabel = currentFinancialYear?.label
  const fyChip = fyLabel ? (
    <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs font-medium">
      FY {fyLabel}
      {currentFinancialYear?.closed ? ' · Closed' : ''}
    </span>
  ) : null

  return (
    <FinancesContext.Provider value={{ organizationId, period, readOnly }}>
      <MotionConfig reducedMotion="user">
        <PageContent>
          <Tabs
            value={tab}
            onValueChange={(value) => onTabChange(value as FinancesTab)}
            className="w-full gap-3"
          >
            <div className="bg-background/90 sticky top-0 z-20 -mx-4 space-y-2 px-4 pb-2 backdrop-blur-md md:static md:mx-0 md:space-y-3 md:bg-transparent md:px-0 md:pb-0 md:backdrop-blur-none">
              {isReportTab || fyChip ? (
                <div className="flex flex-wrap items-center gap-2">
                  {isReportTab ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 gap-1.5 rounded-full px-3 text-xs sm:rounded-4xl sm:text-sm"
                          />
                        }
                      >
                        Period: {PERIOD_LABELS[period]}
                        <ChevronDown className="size-3.5 shrink-0 sm:size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        {PERIOD_FILTER_VALUES.map((value) => (
                          <DropdownMenuCheckboxItem
                            key={value}
                            checked={period === value}
                            onCheckedChange={() => onPeriodChange(value)}
                          >
                            {PERIOD_LABELS[value]}
                          </DropdownMenuCheckboxItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                  {fyChip}
                </div>
              ) : null}

              <TabsList className="bg-muted h-11 w-full gap-0 rounded-full p-1 shadow-none group-data-horizontal/tabs:h-11">
                {TABS.map(({ value, label }) => (
                  <TabsTrigger
                    key={value}
                    value={value}
                    className="text-muted-foreground data-active:text-foreground relative h-9 flex-1 rounded-full px-1.5 text-[11px] font-medium whitespace-nowrap shadow-none transition-colors data-active:bg-transparent data-active:font-semibold data-active:shadow-none sm:px-3 sm:text-sm dark:data-active:bg-transparent"
                  >
                    {tab === value ? (
                      <motion.span
                        layoutId="finances-tab-pill"
                        className="bg-background absolute inset-0 rounded-full shadow-sm"
                        transition={indicatorSpring}
                      />
                    ) : null}
                    <span className="relative z-10 truncate">{label}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <TabsContent value="vouchers" className="min-w-0">
                  <VoucherTab />
                </TabsContent>
                <TabsContent value="ledgers" className="min-w-0">
                  <LedgerTab />
                </TabsContent>
                <TabsContent value="financial-statements" className="min-w-0">
                  <Suspense fallback={<ReportStateCard variant="loading" />}>
                    <FinancialStatementsTab />
                  </Suspense>
                </TabsContent>
                <TabsContent value="closing-balances" className="min-w-0">
                  <Suspense fallback={<ReportStateCard variant="loading" />}>
                    <ClosingBalancesTab />
                  </Suspense>
                </TabsContent>
              </motion.div>
            </AnimatePresence>
          </Tabs>
        </PageContent>
      </MotionConfig>
    </FinancesContext.Provider>
  )
}
