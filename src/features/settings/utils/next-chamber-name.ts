function bumpName(name: string): string {
  const digitMatch = name.match(/^(.*?)(\d+)$/)
  if (digitMatch) {
    const [, prefix, digits] = digitMatch
    const next = String(Number(digits) + 1).padStart(digits.length, '0')
    return `${prefix}${next}`
  }

  // Only treat a trailing letter as a chamber label when it is the whole name
  // ("A") or follows a non-letter ("Chamber A") — not ordinary words ("Cold").
  const letterMatch = name.match(/^(.*[^A-Za-z]|^)([A-Za-z])$/)
  if (letterMatch) {
    const [, prefix, letter] = letterMatch
    if (letter === 'Z') return `${prefix}AA`
    if (letter === 'z') return `${prefix}aa`
    return `${prefix}${String.fromCharCode(letter.charCodeAt(0) + 1)}`
  }

  return `${name} 2`
}

/** Returns the next unique chamber name by incrementing trailing digits/letters. */
export function nextChamberName(
  source: string,
  existingNames: Iterable<string | null | undefined>,
): string {
  const taken = new Set(
    [...existingNames]
      .map((name) => name?.trim())
      .filter((name): name is string => Boolean(name)),
  )

  const base = source.trim() || 'Chamber'
  let candidate = bumpName(base)

  while (taken.has(candidate)) {
    candidate = bumpName(candidate)
  }

  return candidate
}
