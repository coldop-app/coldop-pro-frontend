import type { FinancesPeriod } from '@/features/finances/search'
import type {
  BalanceSheetReport,
  ClosingBalancesReport,
  CreateFinancialYearInput,
  CreateLedgerInput,
  CreateBankVoucherInput,
  CreateVoucherInput,
  FinancialYear,
  LedgerApiRecord,
  LedgerChartType,
  LedgerStatementReport,
  TradingPlReport,
  UpdateLedgerInput,
  UpdateVoucherInput,
  VoucherApiRecord,
  VoucherFilters,
} from '@/features/finances/types'
import { isCompanyBooks } from '@/features/finances/books-source'
import { api } from '@/lib/api/client'

const base = '/api/v1/owner/facility'
const companyBase = '/api/v1/owner/trading/books'

// Financial years

export async function listFinancialYears(
  organizationId: string,
): Promise<FinancialYear[]> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<FinancialYear[]>(`${companyBase}/financial-years`)
    return data
  }
  const { data } = await api.get<FinancialYear[]>(`${base}/financial-years`, {
    params: { organizationId },
  })
  return data
}

export async function ensureCurrentFinancialYear(
  organizationId: string,
): Promise<FinancialYear> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.post<FinancialYear>(
      `${companyBase}/financial-years/ensure-current`,
    )
    return data
  }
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

export async function listLedgerChart(
  organizationId: string,
): Promise<LedgerChartType[]> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<LedgerChartType[]>(`${companyBase}/ledger-chart`)
    return data
  }
  const { data } = await api.get<LedgerChartType[]>(`${base}/ledger-chart`, {
    params: { organizationId },
  })
  return data
}

export async function listLedgers(
  organizationId: string,
  options?: { category?: string; active?: boolean },
): Promise<LedgerApiRecord[]> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<LedgerApiRecord[]>(`${companyBase}/ledgers`, {
      params: {
        category: options?.category,
        active: options?.active === undefined ? undefined : String(options.active),
      },
    })
    return data
  }
  const { data } = await api.get<LedgerApiRecord[]>(`${base}/ledgers`, {
    params: {
      organizationId,
      category: options?.category,
      active: options?.active === undefined ? undefined : String(options.active),
    },
  })
  return data
}

export async function getLedger(
  organizationId: string,
  ledgerId: string,
): Promise<LedgerApiRecord> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<LedgerApiRecord>(
      `${companyBase}/ledgers/${ledgerId}`,
    )
    return data
  }
  const { data } = await api.get<LedgerApiRecord>(`${base}/ledgers/${ledgerId}`, {
    params: { organizationId },
  })
  return data
}

export async function createLedger(
  organizationId: string,
  input: CreateLedgerInput,
): Promise<LedgerApiRecord> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.post<LedgerApiRecord>(`${companyBase}/ledgers`, input)
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.patch<LedgerApiRecord>(
      `${companyBase}/ledgers/${ledgerId}`,
      input,
    )
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    await api.delete(`${companyBase}/ledgers/${ledgerId}`)
    return
  }
  await api.delete(`${base}/ledgers/${ledgerId}`, {
    params: { organizationId },
  })
}

// Vouchers

export async function listVouchers(
  organizationId: string,
  filters: VoucherFilters = {},
): Promise<VoucherApiRecord[]> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<VoucherApiRecord[]>(`${companyBase}/vouchers`, {
      params: {
        from: filters.from,
        to: filters.to,
        ledgerId: filters.ledgerId,
      },
    })
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<VoucherApiRecord>(
      `${companyBase}/vouchers/${voucherId}`,
    )
    return data
  }
  const { data } = await api.get<VoucherApiRecord>(`${base}/vouchers/${voucherId}`, {
    params: { organizationId },
  })
  return data
}

export async function createVoucher(
  organizationId: string,
  input: CreateVoucherInput,
): Promise<VoucherApiRecord> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.post<VoucherApiRecord>(`${companyBase}/vouchers`, input)
    return data
  }
  const { data } = await api.post<VoucherApiRecord>(`${base}/vouchers`, {
    organizationId,
    ...input,
  })
  return data
}

export async function createBankVouchers(
  organizationId: string,
  input: CreateBankVoucherInput,
): Promise<VoucherApiRecord[]> {
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.post<VoucherApiRecord[]>(`${companyBase}/vouchers/bank`, input)
    return data
  }
  const { data } = await api.post<VoucherApiRecord[]>(`${base}/vouchers/bank`, {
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.patch<VoucherApiRecord>(
      `${companyBase}/vouchers/${voucherId}`,
      input,
    )
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.post<VoucherApiRecord>(
      `${companyBase}/vouchers/${voucherId}/cancel`,
    )
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<ClosingBalancesReport>(
      `${companyBase}/reports/closing-balances`,
      { params: { period } },
    )
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<BalanceSheetReport>(
      `${companyBase}/reports/balance-sheet`,
      { params: { period } },
    )
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<TradingPlReport>(
      `${companyBase}/reports/trading-pl`,
      { params: { period } },
    )
    return data
  }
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
  if (isCompanyBooks(organizationId)) {
    const { data } = await api.get<LedgerStatementReport>(
      `${companyBase}/reports/ledger-statement/${ledgerId}`,
      { params: { period } },
    )
    return data
  }
  const { data } = await api.get<LedgerStatementReport>(
    `${base}/reports/ledger-statement/${ledgerId}`,
    { params: { organizationId, period } },
  )
  return data
}
