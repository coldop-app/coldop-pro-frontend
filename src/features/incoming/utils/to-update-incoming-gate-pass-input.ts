import type { IncomingFormValues, UpdateIncomingGatePassInput } from '@/features/incoming/types'
import {
  toCreateIncomingGatePassInput,
  type ToCreateIncomingGatePassInputOptions,
  toEntryDate,
} from '@/features/incoming/utils/to-create-incoming-gate-pass-input'

function optionalText(value: string | undefined | null): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function toWeight(value: number | undefined): number | undefined {
  if (value == null || !Number.isFinite(value)) return undefined
  return Number(value.toFixed(3))
}

/**
 * Like create mapping, but preserves existing lot ids on quantity rows that came from the server.
 * Client-only row ids (new extras) are omitted so the API inserts them.
 */
export function toUpdateIncomingGatePassInput(
  values: IncomingFormValues,
  options: ToCreateIncomingGatePassInputOptions & {
    /** Server lot ids that already exist on this gate pass. */
    existingLotIds: ReadonlySet<string>
  },
): UpdateIncomingGatePassInput {
  const base = toCreateIncomingGatePassInput(values, options)

  const lots = values.quantities
    .filter((row) => (row.qty ?? 0) > 0)
    .map((row) => {
      const lot: UpdateIncomingGatePassInput['lots'][number] = {
        commoditySizeId: row.size,
        initialQuantity: row.qty ?? 0,
      }

      if (options.existingLotIds.has(row.id)) {
        lot.id = row.id
      }

      const chamberId = optionalText(row.chamber)
      const floorId = optionalText(row.floor)
      const rowLabel = optionalText(row.row)
      if (chamberId) lot.chamberId = chamberId
      if (floorId) lot.floorId = floorId
      if (rowLabel) lot.row = rowLabel

      if (options.enableWeightTracking) {
        const weight = toWeight(row.weight)
        if (weight !== undefined) lot.initialWeight = weight
      }

      const lotNumber = optionalText(row.lotNumber)
      if (lotNumber) lot.lotNumber = lotNumber

      return lot
    })

  return {
    ...base,
    entryDate: toEntryDate(values.date),
    lots,
  }
}
