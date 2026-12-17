import { z } from 'zod'
import {
  createOutgoingFormBaseSchema,
  createOutgoingFormSchema,
  type OutgoingFormSchemaConfig,
} from '@/features/outgoing/schemas/outgoing-form-schema'
import type { OutgoingFormValues } from '@/features/outgoing/types'

export const STEPS = ['outgoingDetails', 'charges', 'farmerBilling', 'review'] as const
export type StepId = (typeof STEPS)[number]

/** When Finances is off, charges/recovery UI is hidden. */
export const STEPS_WITHOUT_FINANCES = [
  'outgoingDetails',
  'review',
] as const satisfies readonly StepId[]

export const STEP_LABELS: Record<StepId, string> = {
  outgoingDetails: 'Gate pass details',
  charges: 'Add charges',
  farmerBilling: 'Recover from farmer',
  review: 'Review and submit',
}

export function wizardSteps(financesEnabled: boolean): readonly StepId[] {
  return financesEnabled ? STEPS : STEPS_WITHOUT_FINANCES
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
 * Subset of charges-step ids to recover from the farmer.
 * An empty list is valid: the store bears every labour charge.
 */
export const farmerBillingStepSchema = z.object({
  selectedIds: z.array(z.string()),
})

export function createOutgoingDetailsStepSchema(config: OutgoingFormSchemaConfig) {
  return createOutgoingFormSchema(config)
}

export function createOutgoingWizardSchema(config: OutgoingFormSchemaConfig) {
  return z
    .object({
      outgoingDetails: createOutgoingDetailsStepSchema(config),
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

/** Static schema for typing and the form-level safety net (empty stock caps). */
export const outgoingWizardSchema = createOutgoingWizardSchema({
  requireStockFilter: false,
  availableByAllocationKey: {},
})

export type OutgoingWizardValues = {
  outgoingDetails: OutgoingFormValues
  charges: z.infer<typeof chargesStepSchema>
  farmerBilling: z.infer<typeof farmerBillingStepSchema>
}

export type OutgoingWizardPayload = z.output<ReturnType<typeof createOutgoingWizardSchema>>

/**
 * Highest step index the user may open within `steps`.
 * Schemas used here must be synchronous.
 */
export function getFurthestStepIndex(
  values: OutgoingWizardValues,
  detailsSchema:
    | ReturnType<typeof createOutgoingFormSchema>
    | ReturnType<typeof createOutgoingFormBaseSchema>,
  steps: readonly StepId[] = STEPS,
): number {
  if (!detailsSchema.safeParse(values.outgoingDetails).success) {
    return Math.max(0, steps.indexOf('outgoingDetails'))
  }
  if (!steps.includes('charges')) {
    return steps.indexOf('review')
  }
  if (!chargesStepSchema.safeParse(values.charges).success) {
    return steps.indexOf('charges')
  }
  if (!farmerBillingStepSchema.safeParse(values.farmerBilling).success) {
    return steps.indexOf('farmerBilling')
  }
  return steps.indexOf('review')
}
