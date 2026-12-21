import {
  getRouteApi,
  useCanGoBack,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router'
import { ArrowLeftIcon, ChevronDown } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { useState } from 'react'

import { PageContent } from '@/components/layout/page-content'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { LedgerStatementTable } from '@/features/finances/components/reports/ledger-statement-table'
import { ReportStateCard } from '@/features/finances/components/reports/report-state-card'
import { useLedgerStatement } from '@/features/finances/hooks/use-reports'
import type { FinancesPeriod, LedgerStatementSearch } from '@/features/finances/search'
import { PERIOD_FILTER_VALUES, PERIOD_LABELS } from '@/features/finances/shared/constants'
import { formatDateRange } from '@/features/finances/shared/date-keys'
import { formatBalance } from '@/features/finances/shared/format-currency'
import { pressScaleCompact, tapSpring } from '@/lib/motion'

const ledgerStatementRouteApi = getRouteApi('/_authenticated/finances_/ledgers/$id')
const companyLedgerStatementRouteApi = getRouteApi(
  '/_authenticated/trading/books_/ledgers/$id',
)

function LedgerStatementBackButton({
  period,
  homeTo,
}: {
  period: FinancesPeriod
  homeTo: '/finances' | '/trading/books'
}) {
  const router = useRouter()
  const navigate = useNavigate()
  const canGoBack = useCanGoBack()

  function handleBack() {
    if (canGoBack) {
      router.history.back()
      return
    }
    void navigate({ to: homeTo, search: { tab: 'ledgers', period } })
  }

  return (
    <motion.div
      data-motion-press=""
      className="w-fit select-none"
      whileTap={{ scale: pressScaleCompact }}
      transition={tapSpring}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleBack}
        className="text-muted-foreground hover:text-foreground h-8 w-fit shrink-0 gap-1 rounded-full px-2.5 shadow-none"
        aria-label="Go back"
      >
        <ArrowLeftIcon className="size-3.5" data-icon="inline-start" />
        Back
      </Button>
    </motion.div>
  )
}

function PeriodMenu({
  period,
  onChange,
}: {
  period: FinancesPeriod
  onChange: (period: FinancesPeriod) => void
}) {
  return (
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
      <DropdownMenuContent align="end">
        {PERIOD_FILTER_VALUES.map((value) => (
          <DropdownMenuCheckboxItem
            key={value}
            checked={period === value}
            onCheckedChange={() => onChange(value)}
          >
            {PERIOD_LABELS[value]}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function LedgerStatementPage() {
  const { organizationId } = ledgerStatementRouteApi.useRouteContext()
  const { id: ledgerId } = ledgerStatementRouteApi.useParams()
  const search = ledgerStatementRouteApi.useSearch()
  const navigate = ledgerStatementRouteApi.useNavigate()

  return (
    <PageContent>
      <LedgerStatement
        organizationId={organizationId}
        ledgerId={ledgerId}
        search={search}
        homeTo="/finances"
        onPeriodChange={(period) => {
          void navigate({ search: (current) => ({ ...current, period }) })
        }}
      />
    </PageContent>
  )
}

export function CompanyLedgerStatementPage() {
  const { id: ledgerId } = companyLedgerStatementRouteApi.useParams()
  const search = companyLedgerStatementRouteApi.useSearch()
  const navigate = companyLedgerStatementRouteApi.useNavigate()

  return (
    <PageContent>
      <LedgerStatement
        organizationId="company"
        ledgerId={ledgerId}
        search={search}
        homeTo="/trading/books"
        onPeriodChange={(period) => {
          void navigate({ search: (current) => ({ ...current, period }) })
        }}
      />
    </PageContent>
  )
}

function LedgerStatement({
  organizationId,
  ledgerId,
  search,
  homeTo,
  onPeriodChange,
}: {
  organizationId: string
  ledgerId: string
  search: LedgerStatementSearch
  homeTo: '/finances' | '/trading/books'
  onPeriodChange: (period: FinancesPeriod) => void
}) {
  const { data: report } = useLedgerStatement(organizationId, ledgerId, search.period)
  const [groupByDate, setGroupByDate] = useState(true)

  const periodLabel = `${PERIOD_LABELS[search.period]} (${formatDateRange(report.from, report.to)})`
  const closingBalance = formatBalance(report.closingBalance, report.closingBalanceSide)

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <LedgerStatementBackButton period={search.period} homeTo={homeTo} />
      <PeriodMenu period={search.period} onChange={onPeriodChange} />
    </div>
  )

  if (report.entries.length === 0 && report.openingBalance === 0) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="flex flex-col gap-4">
          {toolbar}
          <ReportStateCard
            variant="empty"
            title={`No transactions in ${report.ledger.name}`}
            message={`This ledger has no posted entries for ${periodLabel}. Try another period if vouchers exist outside this range.`}
          />
        </div>
      </MotionConfig>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={`${ledgerId}-${search.period}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex flex-col gap-4"
      >
        {toolbar}

        <Card className="overflow-hidden">
          <CardHeader className="border-border bg-primary text-primary-foreground border-b px-3 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="font-heading text-primary-foreground text-lg font-semibold sm:text-xl">
                  Statement of Account
                </CardTitle>
                <p className="mt-1 text-sm font-medium sm:text-base">{report.ledger.name}</p>
              </div>
              <p className="text-xs tabular-nums opacity-90 sm:text-sm">Period: {periodLabel}</p>
            </div>
          </CardHeader>

          <div className="border-border bg-muted flex flex-col gap-2 border-b px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6">
            <span className="text-sm font-medium">
              {`${report.ledger.subType} › ${report.ledger.category}`}{' '}
              [{report.ledger.type}]
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Switch
                  id="ledger-statement-group-by-date"
                  size="sm"
                  checked={groupByDate}
                  onCheckedChange={setGroupByDate}
                />
                <Label htmlFor="ledger-statement-group-by-date" className="cursor-pointer text-sm">
                  Group by date
                </Label>
              </div>
              <motion.span
                key={closingBalance}
                initial={{ opacity: 0.6, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm font-semibold tabular-nums sm:text-base"
              >
                {closingBalance}
              </motion.span>
            </div>
          </div>

          <CardContent className="overflow-x-auto p-3 sm:p-4 md:p-6">
            <LedgerStatementTable statement={report} groupByDate={groupByDate} />
          </CardContent>

          <div className="border-border bg-muted/50 border-t px-3 py-3 sm:px-6 sm:py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold sm:text-base">Closing Balance:</span>
              <span className="text-primary text-lg font-semibold tabular-nums sm:text-xl">
                {closingBalance}
              </span>
            </div>
          </div>
        </Card>
      </motion.div>
    </MotionConfig>
  )
}

export function LedgerStatementRouteError({ error }: ErrorComponentProps) {
  const { period } = ledgerStatementRouteApi.useSearch()
  const message = error instanceof Error ? error.message : 'Failed to load ledger statement'

  return (
    <PageContent>
      <MotionConfig reducedMotion="user">
        <div className="flex flex-col gap-4">
          <LedgerStatementBackButton period={period} homeTo="/finances" />
          <ReportStateCard variant="error" message={message} />
        </div>
      </MotionConfig>
    </PageContent>
  )
}

export function CompanyLedgerStatementRouteError({ error }: ErrorComponentProps) {
  const { period } = companyLedgerStatementRouteApi.useSearch()
  const message = error instanceof Error ? error.message : 'Failed to load ledger statement'

  return (
    <PageContent>
      <MotionConfig reducedMotion="user">
        <div className="flex flex-col gap-4">
          <LedgerStatementBackButton period={period} homeTo="/trading/books" />
          <ReportStateCard variant="error" message={message} />
        </div>
      </MotionConfig>
    </PageContent>
  )
}
