import { z } from 'zod'
import {
  createIncomingFormSchema,
  type IncomingFormSchemaConfig,
} from '@/features/incoming/schemas/incoming-form-schema'
import type { IncomingFormValues as GatePassFormValues } from '@/features/incoming/types'

export const STEPS = ['gatePass', 'charges', 'farmerBilling', 'review'] as const
export type StepId = (typeof STEPS)[number]

export const STEP_LABELS: Record<StepId, string> = {
  gatePass: 'Gate pass details',
  charges: 'Add charges',
  farmerBilling: 'Recover from farmer',
  review: 'Review and submit',
}

export const chargesStepSchema = z
  .object({
    selectedIds: z.array(z.string()),
    labourThekedarLedgerId: z.string().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.selectedIds.length === 0) return
    if (value.labourThekedarLedgerId == null || value.labourThekedarLedgerId.trim() === '') {
      ctx.addIssue({
        code: 'custom',
        message: 'Select a labour thekedar ledger when charges are selected.',
        path: ['labourThekedarLedgerId'],
      })
    }
  })

/**
 * Step 3: subset of Step 2 charge ids to recover from the farmer.
 * An empty list is valid: the store bears every labour charge.
 */
export const farmerBillingStepSchema = z.object({
  selectedIds: z.array(z.string()),
})

export function createGatePassStepSchema(config: IncomingFormSchemaConfig) {
  return createIncomingFormSchema(config)
}

export function createIncomingWizardSchema(config: IncomingFormSchemaConfig) {
  return z
    .object({
      gatePass: createGatePassStepSchema(config),
      charges: chargesStepSchema,
      farmerBilling: farmerBillingStepSchema,
    })
    .superRefine((value, ctx) => {
      const labourIds = new Set(value.charges.selectedIds)
      for (const id of value.farmerBilling.selectedIds) {
        if (!labourIds.has(id)) {
          ctx.addIssue({
            code: 'custom',
            message: 'Recovery charges must be selected in Add charges first.',
            path: ['farmerBilling', 'selectedIds'],
          })
          return
        }
      }
    })
}

/** Static schema for typing and the form-level safety net (relaxed gate-pass requirements). */
export const incomingWizardSchema = createIncomingWizardSchema({
  requireCommodity: false,
  requireStockFilter: false,
  bagSizes: [],
  requireWeight: false,
})

export type IncomingWizardValues = {
  gatePass: GatePassFormValues
  charges: z.infer<typeof chargesStepSchema>
  farmerBilling: z.infer<typeof farmerBillingStepSchema>
}

export type IncomingWizardPayload = z.output<ReturnType<typeof createIncomingWizardSchema>>

/** Highest step index the user may open. Schemas used here must be synchronous. */
export function getFurthestStepIndex(
  values: IncomingWizardValues,
  gatePassSchema: z.ZodType<GatePassFormValues>,
): number {
  if (!gatePassSchema.safeParse(values.gatePass).success) return 0
  if (!chargesStepSchema.safeParse(values.charges).success) return 1
  if (!farmerBillingStepSchema.safeParse(values.farmerBilling).success) return 2
  return 3
}
