import type { FinancesPeriod } from '@/features/finances/search'
import type {
  BalanceSheetReport,
  ClosingBalancesReport,
  CreateFinancialYearInput,
  CreateLedgerInput,
  CreateVoucherInput,
  FinancialYear,
  LedgerApiRecord,
  LedgerGroup,
  LedgerStatementReport,
  TradingPlReport,
  UpdateLedgerInput,
  UpdateVoucherInput,
  VoucherApiRecord,
  VoucherFilters,
} from '@/features/finances/types'
import { api } from '@/lib/api/client'

const base = '/api/v1/owner/facility'

// Financial years

export async function listFinancialYears(
  organizationId: string,
): Promise<FinancialYear[]> {
  const { data } = await api.get<FinancialYear[]>(`${base}/financial-years`, {
    params: { organizationId },
  })
  return data
}

export async function ensureCurrentFinancialYear(
  organizationId: string,
): Promise<FinancialYear> {
  const { data } = await api.post<FinancialYear>(
    `${base}/financial-years/ensure-current`,
    { organizationId },
  )
  return data
}

export async function createFinancialYear(
  organizationId: string,
  input: CreateFinancialYearInput,
): Promise<FinancialYear> {
  const { data } = await api.post<FinancialYear>(`${base}/financial-years`, {
    organizationId,
    ...input,
  })
  return data
}

export async function closeFinancialYear(
  organizationId: string,
  financialYearId: string,
): Promise<FinancialYear> {
  const { data } = await api.post<FinancialYear>(
    `${base}/financial-years/${financialYearId}/close`,
    { organizationId },
  )
  return data
}

// Chart of accounts

export async function listLedgerGroups(
  organizationId: string,
): Promise<LedgerGroup[]> {
  const { data } = await api.get<LedgerGroup[]>(`${base}/ledger-groups`, {
    params: { organizationId },
  })
  return data
}

export async function listLedgers(
  organizationId: string,
  options?: { groupSystemKey?: string; active?: boolean },
): Promise<LedgerApiRecord[]> {
  const { data } = await api.get<LedgerApiRecord[]>(`${base}/ledgers`, {
    params: {
      organizationId,
      groupSystemKey: options?.groupSystemKey,
      active: options?.active === undefined ? undefined : String(options.active),
    },
  })
  return data
}

export async function getLedger(
  organizationId: string,
  ledgerId: string,
): Promise<LedgerApiRecord> {
  const { data } = await api.get<LedgerApiRecord>(`${base}/ledgers/${ledgerId}`, {
    params: { organizationId },
  })
  return data
}

export async function createLedger(
  organizationId: string,
  input: CreateLedgerInput,
): Promise<LedgerApiRecord> {
  const { data } = await api.post<LedgerApiRecord>(`${base}/ledgers`, {
    organizationId,
    ...input,
  })
  return data
}

export async function updateLedger(
  organizationId: string,
  ledgerId: string,
  input: UpdateLedgerInput,
): Promise<LedgerApiRecord> {
  const { data } = await api.patch<LedgerApiRecord>(`${base}/ledgers/${ledgerId}`, {
    organizationId,
    ...input,
  })
  return data
}

export async function deleteLedger(
  organizationId: string,
  ledgerId: string,
): Promise<void> {
  await api.delete(`${base}/ledgers/${ledgerId}`, {
    params: { organizationId },
  })
}

// Vouchers

export async function listVouchers(
  organizationId: string,
  filters: VoucherFilters = {},
): Promise<VoucherApiRecord[]> {
  const { data } = await api.get<VoucherApiRecord[]>(`${base}/vouchers`, {
    params: {
      organizationId,
      from: filters.from,
      to: filters.to,
      ledgerId: filters.ledgerId,
    },
  })
  return data
}

export async function getVoucher(
  organizationId: string,
  voucherId: string,
): Promise<VoucherApiRecord> {
  const { data } = await api.get<VoucherApiRecord>(`${base}/vouchers/${voucherId}`, {
    params: { organizationId },
  })
  return data
}

export async function createVoucher(
  organizationId: string,
  input: CreateVoucherInput,
): Promise<VoucherApiRecord> {
  const { data } = await api.post<VoucherApiRecord>(`${base}/vouchers`, {
    organizationId,
    ...input,
  })
  return data
}

export async function updateVoucher(
  organizationId: string,
  voucherId: string,
  input: UpdateVoucherInput,
): Promise<VoucherApiRecord> {
  const { data } = await api.patch<VoucherApiRecord>(
    `${base}/vouchers/${voucherId}`,
    { organizationId, ...input },
  )
  return data
}

export async function cancelVoucher(
  organizationId: string,
  voucherId: string,
): Promise<VoucherApiRecord> {
  const { data } = await api.post<VoucherApiRecord>(
    `${base}/vouchers/${voucherId}/cancel`,
    { organizationId },
  )
  return data
}

// Reports

export async function getClosingBalances(
  organizationId: string,
  period: FinancesPeriod,
): Promise<ClosingBalancesReport> {
  const { data } = await api.get<ClosingBalancesReport>(
    `${base}/reports/closing-balances`,
    { params: { organizationId, period } },
  )
  return data
}

export async function getBalanceSheet(
  organizationId: string,
  period: FinancesPeriod,
): Promise<BalanceSheetReport> {
  const { data } = await api.get<BalanceSheetReport>(
    `${base}/reports/balance-sheet`,
    { params: { organizationId, period } },
  )
  return data
}

export async function getTradingPl(
  organizationId: string,
  period: FinancesPeriod,
): Promise<TradingPlReport> {
  const { data } = await api.get<TradingPlReport>(`${base}/reports/trading-pl`, {
    params: { organizationId, period },
  })
  return data
}

export async function getLedgerStatement(
  organizationId: string,
  ledgerId: string,
  period: FinancesPeriod,
): Promise<LedgerStatementReport> {
  const { data } = await api.get<LedgerStatementReport>(
    `${base}/reports/ledger-statement/${ledgerId}`,
    { params: { organizationId, period } },
  )
  return data
}
