/**
 * Calendar-day helpers for `YYYY-MM-DD` keys. All conversions use the device's local
 * calendar (IST for our users) — never `toISOString()`, which shifts to UTC and can
 * land on the previous day before 05:30 IST.
 */

const dateKeyPattern = /^(\d{4})-(\d{2})-(\d{2})/

const displayFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(value: string | null | undefined): Date | undefined {
  const match = value ? dateKeyPattern.exec(value) : null
  if (!match) return undefined
  const [, year, month, day] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  return Number.isNaN(date.getTime()) ? undefined : date
}

/** Local calendar day of a timestamp (e.g. `createdAt`). */
export function timestampToDateKey(value: string): string | undefined {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : toDateKey(date)
}

export function formatDateKey(value: string | null | undefined): string {
  const date = parseDateKey(value)
  return date ? displayFormatter.format(date) : '—'
}

export function formatDateRange(from: string, to: string): string {
  return `${formatDateKey(from)} → ${formatDateKey(to)}`
}
