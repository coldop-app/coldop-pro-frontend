import { z } from 'zod'
import {
  createDirectShedFormSchema,
  type DirectShedFormSchemaConfig,
  type DirectShedFormValues,
} from '@/features/shed/schemas/direct-shed-form-schema'
import {
  chargesStepSchema,
  farmerBillingStepSchema,
} from '@/features/shed/wizard/schema'

export const STEPS = ['directShedDetails', 'charges', 'farmerBilling', 'review'] as const
export type StepId = (typeof STEPS)[number]

export const STEP_LABELS: Record<StepId, string> = {
  directShedDetails: 'Shed details',
  charges: 'Add Charges',
  farmerBilling: 'Recover from farmer',
  review: 'Review and submit',
}

export { chargesStepSchema, farmerBillingStepSchema }

export function createDirectShedDetailsStepSchema(config: DirectShedFormSchemaConfig) {
  return createDirectShedFormSchema(config)
}

export function createDirectShedWizardSchema(config: DirectShedFormSchemaConfig) {
  return z
    .object({
      directShedDetails: createDirectShedDetailsStepSchema(config),
      charges: chargesStepSchema,
      farmerBilling: farmerBillingStepSchema,
    })
    .superRefine((value, ctx) => {
      const labourIds = new Set(value.charges.selectedIds)
      for (const id of value.farmerBilling.selectedIds) {
        if (!labourIds.has(id)) {
          ctx.addIssue({
            code: 'custom',
            message: 'Recovery charges must be selected in Add Charges first.',
            path: ['farmerBilling', 'selectedIds'],
          })
          return
        }
      }
    })
}

export const directShedWizardSchema = createDirectShedWizardSchema({
  bagSizes: [],
  requireWeight: false,
})

export type DirectShedWizardValues = {
  directShedDetails: DirectShedFormValues
  charges: z.infer<typeof chargesStepSchema>
  farmerBilling: z.infer<typeof farmerBillingStepSchema>
}

export type DirectShedWizardPayload = z.output<ReturnType<typeof createDirectShedWizardSchema>>

/** Highest step index the user may open. */
export function getFurthestStepIndex(
  values: DirectShedWizardValues,
  detailsSchema: ReturnType<typeof createDirectShedFormSchema>,
): number {
  if (!detailsSchema.safeParse(values.directShedDetails).success) return 0
  if (!chargesStepSchema.safeParse(values.charges).success) return 1
  if (!farmerBillingStepSchema.safeParse(values.farmerBilling).success) return 2
  return 3
}
