import type { Ledger, LedgerApiRecord, LedgerNature, LedgerType } from '@/features/finances/types'

export function natureToLedgerType(nature: LedgerNature): LedgerType {
  switch (nature) {
    case 'asset':
      return 'Asset'
    case 'liability':
      return 'Liability'
    case 'income':
      return 'Income'
    case 'expense':
      return 'Expense'
    case 'equity':
      return 'Equity'
  }
}

export function mapLedgerApiToUi(record: LedgerApiRecord): Ledger {
  return {
    id: record.id,
    name: record.name,
    type: record.type ?? natureToLedgerType(record.nature),
    nature: record.nature,
    subType: record.subType,
    category: record.category,
    normalBalance: record.normalBalance,
    openingBalance: record.openingBalance,
    openingBalanceSide: record.openingBalanceSide,
    balance: record.balance,
    balanceSide: record.balanceSide,
    transactionCount: record.transactionCount,
    createdAt: record.createdAt,
    farmerAccountId: record.farmerAccountId,
    tradingLedgerId: record.tradingLedgerId ?? null,
    isSystem: record.isSystem,
    active: record.active,
  }
}

export function ledgerKindLabel(ledger: Ledger): 'System' | 'Farmer' | 'Party' | 'Custom' {
  if (ledger.isSystem) return 'System'
  if (ledger.farmerAccountId) return 'Farmer'
  if (ledger.tradingLedgerId) return 'Party'
  return 'Custom'
}

export function canDeleteLedger(ledger: Ledger): boolean {
  return (
    !ledger.isSystem &&
    !ledger.farmerAccountId &&
    !ledger.tradingLedgerId &&
    ledger.transactionCount === 0
  )
}

/** System, farmer, and party ledgers keep their name; only the opening balance is editable. */
export function canEditLedgerName(ledger: Ledger): boolean {
  return !ledger.isSystem && !ledger.farmerAccountId && !ledger.tradingLedgerId
}

/** Farmer, party, and system ledgers keep their classification. */
export function canEditLedgerClassification(ledger: Ledger): boolean {
  return canEditLedgerName(ledger)
}

/** Party ledgers keep openings on the trading party screens. */
export function canEditLedgerOpening(ledger: Ledger): boolean {
  return !ledger.tradingLedgerId
}

export function canEditLedger(ledger: Ledger): boolean {
  return canEditLedgerName(ledger) || canEditLedgerOpening(ledger)
}

/** True when the balance sits on the side opposite the ledger's nature (e.g. cash in credit). */
export function isAbnormalBalance(ledger: Ledger): boolean {
  return ledger.balance !== 0 && ledger.balanceSide !== ledger.normalBalance
}

export function isCashOrBankLedger(ledger: Ledger): boolean {
  return ledger.category === 'Cash' || ledger.category === 'Bank Accounts'
}

export function isBankLedger(ledger: Ledger): boolean {
  return ledger.category === 'Bank Accounts'
}
