import * as z from 'zod'
import { BAG_SIZES, BAG_TYPES, DEFAULT_BAG_TYPE } from '@/lib/constants'
import { recordId } from '@/features/shed/schemas/shed-form-schema'

export const directShedQuantityRowSchema = z.object({
  id: z.string(),
  size: z.string(),
  isExtra: z.boolean(),
  qty: z.number().nonnegative('Quantity cannot be negative.').optional(),
  weight: z.number().nonnegative('Weight cannot be negative.').optional(),
  bagType: z.enum(BAG_TYPES),
})

export type DirectShedQuantityRow = z.infer<typeof directShedQuantityRowSchema>

export type DirectShedFormSchemaConfig = {
  bagSizes: string[]
  requireWeight: boolean
}

function createDirectShedQuantitiesSchema(allowedSizes: string[], requireWeight: boolean) {
  return z.array(directShedQuantityRowSchema).superRefine((rows, ctx) => {
    let hasActiveRow = false

    rows.forEach((row, index) => {
      if (row.isExtra && row.size === '') {
        ctx.addIssue({
          code: 'custom',
          message: 'Select a bag size.',
          path: [index, 'size'],
        })
        return
      }

      if (row.size !== '' && allowedSizes.length > 0 && !allowedSizes.includes(row.size)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Select a valid bag size.',
          path: [index, 'size'],
        })
      }

      const qty = row.qty ?? 0
      if (qty <= 0) return

      if (requireWeight && row.weight === undefined) {
        ctx.addIssue({
          code: 'custom',
          message: 'Weight per bag is required when quantity is entered.',
          path: [index, 'weight'],
        })
      }

      hasActiveRow = true
    })

    if (!hasActiveRow) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter at least one bag quantity.',
        path: [],
      })
    }
  })
}

export function createDirectShedFormSchema(config: DirectShedFormSchemaConfig) {
  return z.object({
    farmerAccountId: recordId,
    commodityId: z.string().min(1, 'Select a commodity.'),
    varietyId: z.string().min(1, 'Select a variety.'),
    shedOptionId: z.string().min(1, 'Select a shed.'),
    date: z.string().datetime('Select a valid date.'),
    manualParchiNumber: z.string(),
    remarks: z.string().max(500, 'Use 500 characters or fewer.'),
    quantities: createDirectShedQuantitiesSchema(config.bagSizes, config.requireWeight),
  })
}

export const directShedFormSchema = createDirectShedFormSchema({
  bagSizes: [],
  requireWeight: false,
})

export type DirectShedFormValues = z.infer<typeof directShedFormSchema>

function resolveBagSizes(sizes: string[]): string[] {
  return sizes.length > 0 ? sizes : [...BAG_SIZES]
}

let nextDirectShedQuantityRowId = 0

function createDirectShedQuantityRowId(): string {
  nextDirectShedQuantityRowId += 1
  return `direct-shed-qty-${nextDirectShedQuantityRowId}`
}

export function createDefaultDirectShedQuantities(sizes: string[] = []): DirectShedQuantityRow[] {
  return resolveBagSizes(sizes).map((size) => ({
    id: createDirectShedQuantityRowId(),
    size,
    isExtra: false,
    qty: undefined,
    weight: undefined,
    bagType: DEFAULT_BAG_TYPE,
  }))
}

export function createEmptyDirectShedQuantityRow(): DirectShedQuantityRow {
  return {
    id: createDirectShedQuantityRowId(),
    size: '',
    isExtra: true,
    qty: undefined,
    weight: undefined,
    bagType: DEFAULT_BAG_TYPE,
  }
}

export function createDefaultDirectShedFormValues(overrides?: {
  commodityId?: string
  date?: string
  bagSizeIds?: string[]
}): DirectShedFormValues {
  return {
    farmerAccountId: '',
    commodityId: overrides?.commodityId ?? '',
    varietyId: '',
    shedOptionId: '',
    date: overrides?.date ?? new Date().toISOString(),
    manualParchiNumber: '',
    remarks: '',
    quantities: createDefaultDirectShedQuantities(overrides?.bagSizeIds ?? []),
  }
}

/** Bags across quantity rows with qty > 0. */
export function sumDirectShedQuantityBags(
  quantities: readonly Pick<DirectShedQuantityRow, 'qty'>[],
): number {
  let bags = 0
  for (const row of quantities) {
    const qty = row.qty ?? 0
    if (qty > 0) bags += qty
  }
  return bags
}

/**
 * Net weight (kg) = Σ(qty × weightPerBag) for rows that have both qty > 0 and a weight.
 * Form `weight` is kg per bag.
 */
export function sumDirectShedNetWeight(
  quantities: readonly Pick<DirectShedQuantityRow, 'qty' | 'weight'>[],
): number {
  let net = 0
  for (const row of quantities) {
    const qty = row.qty ?? 0
    if (qty <= 0 || row.weight == null) continue
    net += qty * row.weight
  }
  return net
}

/** Average kg/bag from net weight and bag count. */
export function averageWeightPerBag(
  netWeight: number | undefined,
  totalBags: number,
): number | undefined {
  if (netWeight == null || totalBags <= 0) return undefined
  return Math.round((netWeight / totalBags) * 100) / 100
}
