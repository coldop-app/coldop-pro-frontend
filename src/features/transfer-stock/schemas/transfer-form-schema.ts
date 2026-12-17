import * as z from 'zod'

export const recordId = z.string().min(1, 'Select a valid record from the list.')

export type TransferFormSchemaConfig = {
  requireStockFilter: boolean
  /** Max allocatable quantity per matrix allocation key (`passId␟size␟bagIndex`). */
  availableByAllocationKey: Record<string, number>
}

function stockFilterSchema(requireStockFilter: boolean) {
  return requireStockFilter ? z.string().min(1, 'Select a stock filter.') : z.string()
}

export function createTransferFormBaseSchema(
  config: Pick<TransferFormSchemaConfig, 'requireStockFilter'>,
) {
  return z.object({
    fromFarmerAccountId: recordId,
    toFarmerAccountId: recordId,
    commodityId: z.string().min(1, 'Select a commodity.'),
    stockFilterOptionId: stockFilterSchema(config.requireStockFilter),
    date: z.string().datetime('Select a valid date.'),
    remarks: z.string().max(500, 'Use 500 characters or fewer.'),
    allocations: z.record(z.string(), z.number()),
  })
}

export function createTransferFormSchema(config: TransferFormSchemaConfig) {
  return createTransferFormBaseSchema(config).superRefine((values, ctx) => {
    if (
      values.fromFarmerAccountId &&
      values.toFarmerAccountId &&
      values.fromFarmerAccountId === values.toFarmerAccountId
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['toFarmerAccountId'],
        message: 'Choose a different farmer to transfer to.',
      })
    }

    const selected = Object.entries(values.allocations).filter(([, quantity]) => quantity > 0)

    if (selected.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['allocations'],
        message: 'Select at least one allocation in the gate passes table',
      })
      return
    }

    for (const [allocationKey, quantity] of selected) {
      const available = config.availableByAllocationKey[allocationKey] ?? 0
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > available) {
        ctx.addIssue({
          code: 'custom',
          path: ['allocations', allocationKey],
          message: 'Each quantity must be a whole number within the available stock.',
        })
      }
    }
  })
}

export const transferFormSchema = createTransferFormSchema({
  requireStockFilter: false,
  availableByAllocationKey: {},
})

export function createDefaultTransferFormValues(overrides?: {
  commodityId?: string
  date?: string
}): z.infer<ReturnType<typeof createTransferFormBaseSchema>> {
  return {
    fromFarmerAccountId: '',
    toFarmerAccountId: '',
    commodityId: overrides?.commodityId ?? '',
    stockFilterOptionId: '',
    date: overrides?.date ?? new Date().toISOString(),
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
