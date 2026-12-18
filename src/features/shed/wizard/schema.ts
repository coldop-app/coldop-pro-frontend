import { z } from 'zod'
import {
  createShedFormBaseSchema,
  createShedFormSchema,
  type ShedFormSchemaConfig,
} from '@/features/shed/schemas/shed-form-schema'
import type { ShedFormValues } from '@/features/shed/types'

export const STEPS = ['shedDetails', 'charges', 'farmerBilling', 'review'] as const
export type StepId = (typeof STEPS)[number]

export const STEP_LABELS: Record<StepId, string> = {
  shedDetails: 'Shed details',
  charges: 'Add Charges',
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

export const farmerBillingStepSchema = z.object({
  selectedIds: z.array(z.string()),
})

export function createShedDetailsStepSchema(config: ShedFormSchemaConfig) {
  return createShedFormSchema(config)
}

export function createShedWizardSchema(config: ShedFormSchemaConfig) {
  return z
    .object({
      shedDetails: createShedDetailsStepSchema(config),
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

export const shedWizardSchema = createShedWizardSchema({
  requireStockFilter: false,
  availableByAllocationKey: {},
})

export type ShedWizardValues = {
  shedDetails: ShedFormValues
  charges: z.infer<typeof chargesStepSchema>
  farmerBilling: z.infer<typeof farmerBillingStepSchema>
}

export type ShedWizardPayload = z.output<ReturnType<typeof createShedWizardSchema>>

/** Highest step index the user may open. */
export function getFurthestStepIndex(
  values: ShedWizardValues,
  shedDetailsSchema:
    | ReturnType<typeof createShedFormSchema>
    | ReturnType<typeof createShedFormBaseSchema>,
): number {
  if (!shedDetailsSchema.safeParse(values.shedDetails).success) return 0
  if (!chargesStepSchema.safeParse(values.charges).success) return 1
  if (!farmerBillingStepSchema.safeParse(values.farmerBilling).success) return 2
  return 3
}
