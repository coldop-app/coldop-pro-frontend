import type { DebitCreditSide, LedgerStatementEntry } from '@/features/finances/types'

export type LedgerStatementDateGroup = {
  dateKey: string
  entries: LedgerStatementEntry[]
  debit: number
  credit: number
  /** Running balance after the day's last entry. */
  balance: number
  balanceSide: DebitCreditSide
}

function sumSide(entries: LedgerStatementEntry[], side: DebitCreditSide): number {
  const paise = entries.reduce(
    (sum, entry) => (entry.side === side ? sum + Math.round(entry.amount * 100) : sum),
    0,
  )
  return paise / 100
}

/** Entries arrive date-ordered from the API, so groups keep that order. */
export function groupLedgerStatementEntriesByDate(
  entries: LedgerStatementEntry[],
): LedgerStatementDateGroup[] {
  const grouped = new Map<string, LedgerStatementEntry[]>()
  for (const entry of entries) {
    const key = entry.date.slice(0, 10)
    const bucket = grouped.get(key) ?? []
    bucket.push(entry)
    grouped.set(key, bucket)
  }

  return Array.from(grouped, ([dateKey, groupEntries]) => {
    const last = groupEntries[groupEntries.length - 1]
    return {
      dateKey,
      entries: groupEntries,
      debit: sumSide(groupEntries, 'debit'),
      credit: sumSide(groupEntries, 'credit'),
      balance: last?.runningBalance ?? 0,
      balanceSide: last?.runningBalanceSide ?? 'debit',
    }
  })
}
