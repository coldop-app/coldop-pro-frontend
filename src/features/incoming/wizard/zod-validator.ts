import type { z } from 'zod'

/**
 * Wrap a Zod schema as a TanStack Form (form-level) validate function.
 * Prefer this when Zod Standard Schema Input/Output diverge from form value types
 * (e.g. `.default()` on nested fields) so installed FormValidateOrFn types stay happy.
 */
export function zodFormValidator<T>(schema: z.ZodType<T>) {
  return ({ value }: { value: T }) => {
    const result = schema.safeParse(value)
    if (result.success) return undefined
    return result.error.issues.map((issue) => issue.message)
  }
}

/** `['quantities', 0, 'chamber']` -> `quantities[0].chamber` (relative to the group). */
function pathToFieldName(path: readonly PropertyKey[]): string {
  return path.reduce<string>((name, segment) => {
    if (typeof segment === 'number') return `${name}[${segment}]`
    const key = String(segment)
    return name === '' ? key : `${name}.${key}`
  }, '')
}

/**
 * Group-level validator (FormGroup): fans Zod issues out to the matching child fields so
 * each input shows its own message. Issues without a path stay on the group itself.
 */
export function zodGroupValidator<T>(schema: z.ZodType<T>) {
  return ({ value }: { value: T }) => {
    const result = schema.safeParse(value)
    if (result.success) return undefined

    const fields: Record<string, string> = {}
    const groupMessages: string[] = []

    for (const issue of result.error.issues) {
      const name = pathToFieldName(issue.path)
      if (name === '') {
        groupMessages.push(issue.message)
        continue
      }
      // Keep the first message per field.
      fields[name] ??= issue.message
    }

    return {
      group: groupMessages.length > 0 ? groupMessages : undefined,
      fields,
    }
  }
}
