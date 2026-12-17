import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import {
  getBalanceSheet,
  getClosingBalances,
  getLedgerStatement,
  getTradingPl,
} from '@/features/finances/api'
import {
  balanceSheetQueryKey,
  closingBalancesQueryKey,
  ledgerStatementQueryKey,
  tradingPlQueryKey,
} from '@/features/finances/hooks/query-keys'
import type { FinancesPeriod } from '@/features/finances/search'

export function closingBalancesQueryOptions(organizationId: string, period: FinancesPeriod) {
  return queryOptions({
    queryKey: closingBalancesQueryKey(organizationId, period),
    queryFn: () => getClosingBalances(organizationId, period),
  })
}

export function useClosingBalances(organizationId: string, period: FinancesPeriod) {
  return useSuspenseQuery(closingBalancesQueryOptions(organizationId, period))
}

export function balanceSheetQueryOptions(organizationId: string, period: FinancesPeriod) {
  return queryOptions({
    queryKey: balanceSheetQueryKey(organizationId, period),
    queryFn: () => getBalanceSheet(organizationId, period),
  })
}

export function useBalanceSheet(organizationId: string, period: FinancesPeriod) {
  return useSuspenseQuery(balanceSheetQueryOptions(organizationId, period))
}

export function tradingPlQueryOptions(organizationId: string, period: FinancesPeriod) {
  return queryOptions({
    queryKey: tradingPlQueryKey(organizationId, period),
    queryFn: () => getTradingPl(organizationId, period),
  })
}

export function useTradingPl(organizationId: string, period: FinancesPeriod) {
  return useSuspenseQuery(tradingPlQueryOptions(organizationId, period))
}

export function ledgerStatementQueryOptions(
  organizationId: string,
  ledgerId: string,
  period: FinancesPeriod,
) {
  return queryOptions({
    queryKey: ledgerStatementQueryKey(organizationId, ledgerId, period),
    queryFn: () => getLedgerStatement(organizationId, ledgerId, period),
  })
}

export function useLedgerStatement(
  organizationId: string,
  ledgerId: string,
  period: FinancesPeriod,
) {
  return useSuspenseQuery(ledgerStatementQueryOptions(organizationId, ledgerId, period))
}
