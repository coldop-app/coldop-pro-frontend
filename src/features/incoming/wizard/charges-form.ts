import { z } from 'zod'

export const chargesStepSchema = z
  .object({
    selectedIds: z.array(z.string()),
    thekedarByChargeId: z.record(z.string(), z.string().nullable()),
    lastThekedarLedgerId: z.string().nullable(),
  })
  .superRefine((value, ctx) => {
    for (const chargeId of value.selectedIds) {
      const thekedarId = value.thekedarByChargeId[chargeId]
      if (thekedarId == null || thekedarId.trim() === '') {
        ctx.addIssue({
          code: 'custom',
          message: 'Select a labour thekedar for each selected charge.',
          path: ['thekedarByChargeId', chargeId],
        })
      }
    }
  })

export type ChargesStepValues = {
  selectedIds: string[]
  thekedarByChargeId: Record<string, string | null>
  lastThekedarLedgerId: string | null
}

export function createEmptyChargesState(): ChargesStepValues {
  return {
    selectedIds: [],
    thekedarByChargeId: {},
    lastThekedarLedgerId: null,
  }
}

export const emptyChargesState: ChargesStepValues = createEmptyChargesState()

export const chargesDraftSchema = z.union([
  z.object({
    selectedIds: z.array(z.string()),
    thekedarByChargeId: z.record(z.string(), z.string().nullable()),
    lastThekedarLedgerId: z.string().nullable().optional(),
  }),
  z.object({
    selectedIds: z.array(z.string()),
    labourThekedarLedgerId: z.string().nullable().optional(),
  }),
])

export type LabourChargeInput = {
  chargeId: string
  labourThekedarLedgerId: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value)
}

/** Restore either the per-charge map or an older pass-level thekedar draft. */
export function migrateChargesDraft(raw: unknown): ChargesStepValues {
  if (!isRecord(raw)) return createEmptyChargesState()

  const selectedIds = Array.isArray(raw.selectedIds)
    ? raw.selectedIds.filter((id): id is string => typeof id === 'string')
    : []

  if (isRecord(raw.thekedarByChargeId)) {
    const thekedarByChargeId: Record<string, string | null> = {}
    for (const chargeId of selectedIds) {
      const value = raw.thekedarByChargeId[chargeId]
      thekedarByChargeId[chargeId] = typeof value === 'string' && value.trim() !== '' ? value : null
    }
    const last =
      typeof raw.lastThekedarLedgerId === 'string' && raw.lastThekedarLedgerId.trim() !== ''
        ? raw.lastThekedarLedgerId
        : (selectedIds
            .map((id) => thekedarByChargeId[id])
            .find((id): id is string => typeof id === 'string' && id.trim() !== '') ?? null)
    return { selectedIds, thekedarByChargeId, lastThekedarLedgerId: last }
  }

  const legacy =
    typeof raw.labourThekedarLedgerId === 'string' && raw.labourThekedarLedgerId.trim() !== ''
      ? raw.labourThekedarLedgerId
      : null
  return {
    selectedIds,
    thekedarByChargeId: Object.fromEntries(selectedIds.map((id) => [id, legacy])),
    lastThekedarLedgerId: legacy,
  }
}

export function chargesFromChargeLines(
  lines: readonly {
    chargeId: string
    labourThekedarLedgerId: string
    recoveredFromFarmer: boolean
  }[],
): { charges: ChargesStepValues; recoverIds: string[] } {
  const selectedIds = lines.map((line) => line.chargeId)
  const thekedarByChargeId = Object.fromEntries(
    lines.map((line) => [line.chargeId, line.labourThekedarLedgerId]),
  )
  return {
    charges: {
      selectedIds,
      thekedarByChargeId,
      lastThekedarLedgerId: lines.at(-1)?.labourThekedarLedgerId ?? null,
    },
    recoverIds: lines.filter((line) => line.recoveredFromFarmer).map((line) => line.chargeId),
  }
}

export function applyChargeSelection(
  current: ChargesStepValues,
  nextIds: string[],
): ChargesStepValues {
  const thekedarByChargeId: Record<string, string | null> = {}
  for (const chargeId of nextIds) {
    thekedarByChargeId[chargeId] =
      current.thekedarByChargeId[chargeId] ?? current.lastThekedarLedgerId
  }
  return {
    selectedIds: nextIds,
    thekedarByChargeId,
    lastThekedarLedgerId: current.lastThekedarLedgerId,
  }
}

export function applyChargeThekedar(
  current: ChargesStepValues,
  chargeId: string,
  ledgerId: string | null,
): ChargesStepValues {
  return {
    selectedIds: current.selectedIds,
    thekedarByChargeId: {
      ...current.thekedarByChargeId,
      [chargeId]: ledgerId,
    },
    lastThekedarLedgerId: ledgerId ?? current.lastThekedarLedgerId,
  }
}

export function labourChargesFromForm(
  charges: ChargesStepValues,
  selectedIds: readonly string[] = charges.selectedIds,
): LabourChargeInput[] {
  return selectedIds.flatMap((chargeId) => {
    const labourThekedarLedgerId = charges.thekedarByChargeId[chargeId]?.trim()
    if (!labourThekedarLedgerId) return []
    return [{ chargeId, labourThekedarLedgerId }]
  })
}

export function labourChargeThekedarName(
  thekedarByChargeId: Record<string, string | null>,
  chargeId: string,
  catalog: readonly { id: string; name: string }[],
): string | null {
  const ledgerId = thekedarByChargeId[chargeId]
  if (ledgerId == null || ledgerId.trim() === '') return null
  return catalog.find((ledger) => ledger.id === ledgerId)?.name ?? null
}

export function migratePersistedDraftCharges(persisted: unknown): unknown {
  if (!isRecord(persisted)) return persisted
  if (isRecord(persisted.drafts)) {
    const drafts: Record<string, unknown> = {}
    for (const [key, draft] of Object.entries(persisted.drafts)) {
      drafts[key] = migratePersistedDraftCharges(draft)
    }
    return { ...persisted, drafts }
  }
  if (isRecord(persisted.values) && 'charges' in persisted.values) {
    return {
      ...persisted,
      values: {
        ...persisted.values,
        charges: migrateChargesDraft(persisted.values.charges),
      },
    }
  }
  return persisted
}
