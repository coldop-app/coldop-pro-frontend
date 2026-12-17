export type LedgerNature = 'asset' | 'liability' | 'income' | 'expense'

export type LedgerType = 'Asset' | 'Liability' | 'Income' | 'Expense'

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

export type LedgerGroup = {
  id: string
  name: string
  nature: LedgerNature
  parentId: string | null
  parentName: string | null
  systemKey: string | null
}

export type LedgerApiRecord = {
  id: string
  groupId: string
  groupName: string
  groupSystemKey: string | null
  parentGroupName: string | null
  nature: LedgerNature
  name: string
  farmerAccountId: string | null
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
  groupId: string
  openingBalance?: number
  openingBalanceSide?: DebitCreditSide
}

export type UpdateLedgerInput = {
  name?: string
  openingBalance?: number
  openingBalanceSide?: DebitCreditSide
  active?: boolean
}

export type CreateVoucherInput = {
  voucherType: VoucherType
  voucherDate: string
  narration?: string
  debitLedgerId: string
  creditLedgerId: string
  amount: number
}

export type UpdateVoucherInput = {
  voucherType?: VoucherType
  voucherDate?: string
  narration?: string | null
  debitLedgerId?: string
  creditLedgerId?: string
  amount?: number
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
  /** Parent group (e.g. Assets) when present, else the group itself. */
  subType: string
  /** Leaf group the ledger sits in (e.g. Cash). */
  category: string
  groupId: string
  groupSystemKey: string | null
  normalBalance: DebitCreditSide
  openingBalance: number
  openingBalanceSide: DebitCreditSide
  balance: number
  balanceSide: DebitCreditSide
  transactionCount: number
  createdAt: string
  farmerAccountId: string | null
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
  groupSystemKey: string | null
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
    groupName: string
    parentGroupName: string | null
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
