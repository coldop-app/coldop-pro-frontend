import type {
  Ledger,
  LedgerApiRecord,
  LedgerNature,
  LedgerType,
} from '@/features/finances/types'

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
  }
}

export function mapLedgerApiToUi(record: LedgerApiRecord): Ledger {
  return {
    id: record.id,
    name: record.name,
    type: natureToLedgerType(record.nature),
    nature: record.nature,
    subType: record.parentGroupName ?? record.groupName,
    category: record.groupName,
    groupId: record.groupId,
    groupSystemKey: record.groupSystemKey,
    normalBalance: record.normalBalance,
    openingBalance: record.openingBalance,
    openingBalanceSide: record.openingBalanceSide,
    balance: record.balance,
    balanceSide: record.balanceSide,
    transactionCount: record.transactionCount,
    createdAt: record.createdAt,
    farmerAccountId: record.farmerAccountId,
    isSystem: record.isSystem,
    active: record.active,
  }
}

export function ledgerKindLabel(ledger: Ledger): 'System' | 'Farmer' | 'Custom' {
  if (ledger.isSystem) return 'System'
  if (ledger.farmerAccountId) return 'Farmer'
  return 'Custom'
}

export function canDeleteLedger(ledger: Ledger): boolean {
  return !ledger.isSystem && !ledger.farmerAccountId && ledger.transactionCount === 0
}

/** System and farmer ledgers keep their name; only the opening balance is editable. */
export function canEditLedgerName(ledger: Ledger): boolean {
  return !ledger.isSystem && !ledger.farmerAccountId
}

/** True when the balance sits on the side opposite the ledger's nature (e.g. cash in credit). */
export function isAbnormalBalance(ledger: Ledger): boolean {
  return ledger.balance !== 0 && ledger.balanceSide !== ledger.normalBalance
}
