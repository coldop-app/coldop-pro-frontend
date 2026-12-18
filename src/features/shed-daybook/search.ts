import type { ShedDaybookSearchBy } from '@/features/shed-daybook/types'

/** Trim and collapse internal whitespace — mirrors backend normalize. */
export function normalizeSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}

/**
 * Whether `q` is long enough to send as a search filter.
 * Pure digit document-number searches allow a single character; everything else needs 2+.
 */
export function shouldApplySearch(
  q: string,
  searchBy: ShedDaybookSearchBy | undefined,
): boolean {
  if (q.length === 0) return false
  if (searchBy === 'documentNumber' && /^\d+$/.test(q)) return q.length >= 1
  return q.length >= 2
}
