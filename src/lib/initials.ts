/** First letters of the first and last words, or first two letters of a single word. */
export function initialsFromName(name: string | undefined | null): string {
  const trimmed = name?.trim()
  if (!trimmed) return '?'

  const parts = trimmed.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    const first = parts[0]?.[0]
    const last = parts[parts.length - 1]?.[0]
    if (first && last) return `${first}${last}`.toUpperCase()
  }

  return trimmed.slice(0, 2).toUpperCase()
}
