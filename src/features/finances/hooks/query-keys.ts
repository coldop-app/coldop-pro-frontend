import type { FinancesPeriod } from '@/features/finances/search'
import type { VoucherFilters } from '@/features/finances/types'

export const financesRootKey = ['finances'] as const

/** Everything cached for one cold storage's books. */
export function financesOrganizationKey(organizationId: string) {
  return [...financesRootKey, organizationId] as const
}

export function financialYearsQueryKey(organizationId: string) {
  return [...financesOrganizationKey(organizationId), 'financial-years'] as const
}

export function ledgerGroupsQueryKey(organizationId: string) {
  return [...financesOrganizationKey(organizationId), 'ledger-groups'] as const
}

export function ledgersQueryKey(organizationId: string) {
  return [...financesOrganizationKey(organizationId), 'ledgers'] as const
}

export function vouchersRootKey(organizationId: string) {
  return [...financesOrganizationKey(organizationId), 'vouchers'] as const
}

export function vouchersQueryKey(organizationId: string, filters: VoucherFilters = {}) {
  return [...vouchersRootKey(organizationId), filters] as const
}

export function financesReportsKey(organizationId: string) {
  return [...financesOrganizationKey(organizationId), 'reports'] as const
}

export function closingBalancesQueryKey(organizationId: string, period: FinancesPeriod) {
  return [...financesReportsKey(organizationId), 'closing-balances', period] as const
}

export function balanceSheetQueryKey(organizationId: string, period: FinancesPeriod) {
  return [...financesReportsKey(organizationId), 'balance-sheet', period] as const
}

export function tradingPlQueryKey(organizationId: string, period: FinancesPeriod) {
  return [...financesReportsKey(organizationId), 'trading-pl', period] as const
}

export function ledgerStatementQueryKey(
  organizationId: string,
  ledgerId: string,
  period: FinancesPeriod,
) {
  return [
    ...financesReportsKey(organizationId),
    'ledger-statement',
    ledgerId,
    period,
  ] as const
}
