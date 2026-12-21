export type LedgerNature = 'asset' | 'liability' | 'income' | 'expense' | 'equity'

export type LedgerType = 'Asset' | 'Liability' | 'Income' | 'Expense' | 'Equity'

export type DebitCreditSide = 'debit' | 'credit'

export type VoucherType = 'journal' | 'receipt' | 'payment' | 'sales' | 'contra'

export type VoucherStatus = 'posted' | 'cancelled'

// API records (mirror coldop-pro-backend finances schemas)

export type FinancialYear = {
  id: string
  startsOn: string
  endsOn: string
  closed: boolean
  label: string
}

export type LedgerChartSubType = {
  name: string
  categories: string[]
}

export type LedgerChartType = {
  type: LedgerType
  nature: LedgerNature
  subTypes: LedgerChartSubType[]
}

export type LedgerApiRecord = {
  id: string
  nature: LedgerNature
  type: LedgerType
  subType: string
  category: string
  name: string
  farmerAccountId: string | null
  tradingLedgerId: string | null
  normalBalance: DebitCreditSide
  openingBalance: number
  openingBalanceSide: DebitCreditSide
  /** Absolute amount on `balanceSide` (opening + current FY movements). */
  balance: number
  balanceSide: DebitCreditSide
  transactionCount: number
  active: boolean
  isSystem: boolean
  createdAt: string
}

export type VoucherSide = {
  ledgerId: string
  name: string
  amount: number
}

export type VoucherLine = {
  ledgerId: string
  name: string
  side: DebitCreditSide
  amount: number
}

export type VoucherApiRecord = {
  id: string
  financialYearId: string
  voucherNumber: string
  voucherType: VoucherType
  voucherDate: string
  narration: string | null
  status: VoucherStatus
  amount: number
  sourceType: string | null
  sourceId: string | null
  farmerAccountId: string | null
  debit: VoucherSide
  credit: VoucherSide
  lines: VoucherLine[]
  createdByUserId: string
  createdAt: string
  cancelledAt: string | null
}

export type CreateFinancialYearInput = {
  startsOn: string
  endsOn: string
}

export type CreateLedgerInput = {
  name: string
  type: LedgerType
  subType: string
  category: string
  openingBalance?: number
}

export type UpdateLedgerInput = {
  name?: string
  type?: LedgerType
  subType?: string
  category?: string
  openingBalance?: number
  active?: boolean
}

export type CreateVoucherInput = {
  voucherType: VoucherType
  voucherDate: string
  narration?: string
  debitLedgerId?: string
  creditLedgerId?: string
  amount?: number
  lines?: { ledgerId: string; side: DebitCreditSide; amount: number }[]
}

export type UpdateVoucherInput = {
  voucherType?: VoucherType
  voucherDate?: string
  narration?: string | null
  debitLedgerId?: string
  creditLedgerId?: string
  amount?: number
  lines?: { ledgerId: string; side: DebitCreditSide; amount: number }[]
}

export type CreateBankVoucherInput = {
  bankLedgerId: string
  rows: {
    voucherDate: string
    ledgerId: string
    receipt?: number
    payment?: number
  }[]
}

export type VoucherFilters = {
  from?: string
  to?: string
  ledgerId?: string
}

export type LedgerFilters = {
  type?: LedgerType
  from?: string
  to?: string
}

// UI rows

export type Ledger = {
  id: string
  name: string
  type: LedgerType
  nature: LedgerNature
  subType: string
  category: string
  normalBalance: DebitCreditSide
  openingBalance: number
  openingBalanceSide: DebitCreditSide
  balance: number
  balanceSide: DebitCreditSide
  transactionCount: number
  createdAt: string
  farmerAccountId: string | null
  tradingLedgerId: string | null
  isSystem: boolean
  active: boolean
}

export type Voucher = {
  id: string
  voucherNo: string
  /** YYYY-MM-DD */
  date: string
  voucherType: VoucherType
  status: VoucherStatus
  debit: string
  credit: string
  debitLedgerId: string
  creditLedgerId: string
  lines: VoucherLine[]
  amount: number
  narration: string
  sourceType: string | null
}

// Reports

export type ClosingBalanceLedger = {
  id: string
  name: string
  farmerAccountId: string | null
  /** Positive on the group's natural side. */
  balance: number
}

export type ClosingBalanceGroup = {
  type: LedgerType
  groupId: string
  category: string
  subType: string
  ledgers: ClosingBalanceLedger[]
  total: number
}

export type ClosingBalancesReport = {
  groupedByType: Record<LedgerType, ClosingBalanceGroup[]>
  totalAssets: number
  totalLiabilities: number
  /** Income − expense from the start of the books up to `to`. */
  netProfitLoss: number
  /** Debit − credit of all ledger opening balances. */
  openingBalanceDifference: number
  totalLiabilitiesAndEquity: number
  isBalanced: boolean
  from: string
  to: string
}

export type BalanceSheetRow = {
  label: string
  amount: number | null
  groupId?: string | null
  isHeader?: boolean
  isTotal?: boolean
  isProfit?: boolean
}

export type BalanceSheetReport = {
  liabilityRows: BalanceSheetRow[]
  assetRows: BalanceSheetRow[]
  totalLiabilitiesAndEquity: number
  totalAssets: number
  isBalanced: boolean
  profitAndLoss: {
    broughtForward: number
    currentPeriod: number
    total: number
  }
  openingBalanceDifference: number
  from: string
  to: string
}

export type TradingPlRow = {
  label: string
  amount: number
  ledgerId: string | null
  highlight: boolean
  isProfit?: boolean
}

export type TradingPlReport = {
  tradingDebit: TradingPlRow[]
  tradingCredit: TradingPlRow[]
  directIncomeTotal: number
  directExpenseTotal: number
  grossProfit: number
  tradingTotal: number
  pnlDebit: TradingPlRow[]
  pnlCredit: TradingPlRow[]
  indirectIncomeTotal: number
  indirectExpenseTotal: number
  netProfitLoss: number
  pnlTotal: number
  from: string
  to: string
}

export type LedgerStatementEntry = {
  id: string
  voucherId: string
  voucherNumber: string
  voucherType: VoucherType
  date: string
  narration: string | null
  sourceType: string | null
  counterpartyLedgerId: string | null
  counterpartyName: string | null
  side: DebitCreditSide
  amount: number
  runningBalance: number
  runningBalanceSide: DebitCreditSide
}

export type LedgerStatementReport = {
  ledger: {
    id: string
    name: string
    nature: LedgerNature
    type: LedgerType
    category: string
    subType: string
    farmerAccountId: string | null
  }
  openingBalance: number
  openingBalanceSide: DebitCreditSide
  entries: LedgerStatementEntry[]
  totalDebit: number
  totalCredit: number
  closingBalance: number
  closingBalanceSide: DebitCreditSide
  from: string
  to: string
}
