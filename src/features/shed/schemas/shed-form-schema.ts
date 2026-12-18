import * as z from 'zod'

export const recordId = z.string().min(1, 'Select a valid record from the list.')

export type ShedFormSchemaConfig = {
  requireStockFilter: boolean
  /** Max allocatable quantity keyed by source incoming lot id. */
  availableByAllocationKey: Record<string, number>
  /** Variety label for each source lot id — used to reject multi-variety selections. */
  varietyByLotId?: Record<string, string>
}

function stockFilterSchema(requireStockFilter: boolean) {
  return requireStockFilter ? z.string().min(1, 'Select a stock filter.') : z.string()
}

export function createShedFormBaseSchema(config: Pick<ShedFormSchemaConfig, 'requireStockFilter'>) {
  return z.object({
    farmerAccountId: recordId,
    commodityId: z.string().min(1, 'Select a commodity.'),
    stockFilterOptionId: stockFilterSchema(config.requireStockFilter),
    shedOptionId: z.string().min(1, 'Select a shed.'),
    date: z.string().datetime('Select a valid date.'),
    manualParchiNumber: z.string(),
    remarks: z.string().max(500, 'Use 500 characters or fewer.'),
    /** Quantity keyed by source incoming gate pass lot id. */
    allocations: z.record(z.string(), z.number()),
  })
}

export function createShedFormSchema(config: ShedFormSchemaConfig) {
  return createShedFormBaseSchema(config).superRefine((values, ctx) => {
    const selected = Object.entries(values.allocations).filter(([, quantity]) => quantity > 0)

    if (selected.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['allocations'],
        message: 'Select at least one allocation in the gate passes table',
      })
      return
    }

    const varieties = new Set<string>()
    for (const [lotId, quantity] of selected) {
      const available = config.availableByAllocationKey[lotId] ?? 0
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > available) {
        ctx.addIssue({
          code: 'custom',
          path: ['allocations', lotId],
          message: 'Each quantity must be a whole number within the available stock.',
        })
      }
      const variety = config.varietyByLotId?.[lotId]?.trim()
      if (variety) varieties.add(variety)
    }

    if (varieties.size > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['allocations'],
        message: 'Select lots from a single variety only.',
      })
    }
  })
}

export const shedFormSchema = createShedFormSchema({
  requireStockFilter: false,
  availableByAllocationKey: {},
})

export function createDefaultShedFormValues(overrides?: {
  commodityId?: string
  date?: string
}): z.infer<ReturnType<typeof createShedFormBaseSchema>> {
  return {
    farmerAccountId: '',
    commodityId: overrides?.commodityId ?? '',
    stockFilterOptionId: '',
    shedOptionId: '',
    date: overrides?.date ?? new Date().toISOString(),
    manualParchiNumber: '',
    remarks: '',
    allocations: {},
  }
}

export function getAllocationsErrorMessage(error: z.ZodError): string | null {
  const issue = error.issues.find(
    (item) => item.path[0] === 'allocations' && typeof item.message === 'string',
  )
  return issue?.message ?? null
}
