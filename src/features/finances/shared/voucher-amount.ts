export function hasAtMostTwoDecimals(value: number) {
  return Number(value.toFixed(2)) === value
}

export function parseVoucherAmount(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const amount = Number(trimmed)
  if (!Number.isFinite(amount) || amount < 0.01 || !hasAtMostTwoDecimals(amount)) return null
  return amount
}
