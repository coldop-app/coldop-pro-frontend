import { z } from 'zod'
import type { ShedGradingFormValues } from '@/features/shed/schemas/shed-grading-form-types'
import { getActiveGradingQuantityRows } from '@/features/shed/schemas/shed-grading-form-types'
import {
  chargesStepSchema,
  farmerBillingStepSchema,
} from '@/features/shed/wizard/schema'

export const STEPS = [
  'selectSources',
  'gradingDetails',
  'charges',
  'farmerBilling',
  'review',
] as const
export type StepId = (typeof STEPS)[number]

export const STEP_LABELS: Record<StepId, string> = {
  selectSources: 'Select gate passes',
  gradingDetails: 'Grading details',
  charges: 'Add charges',
  farmerBilling: 'Recover from farmer',
  review: 'Review and submit',
}

export const selectSourcesStepSchema = z.object({
  farmerAccountId: z.string().trim().min(1),
  commodityId: z.string().trim().min(1),
  varietyId: z.string().trim().min(1),
  selectedSources: z
    .array(
      z.object({
        kind: z.enum(['storage_to_shed', 'direct_entry_to_shed']),
        id: z.string().trim().min(1),
      }),
    )
    .min(1),
})

export type GradingDetailsStepConfig = {
  requireWeight: boolean
}

export function createGradingDetailsStepSchema(config: GradingDetailsStepConfig = {
  requireWeight: false,
}) {
  return z
    .object({
      manualParchiNumber: z.string(),
      date: z.string().trim().min(1),
      quantities: z.array(z.unknown()),
      wastageQuantity: z.number().optional(),
      remarks: z.string(),
    })
    .superRefine((value, ctx) => {
      const rows = getActiveGradingQuantityRows(
        value.quantities as ShedGradingFormValues['quantities'],
      )
      if (rows.length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: 'Enter at least one graded bag quantity.',
          path: ['quantities'],
        })
      }
      if (config.requireWeight) {
        for (const [index, row] of (
          value.quantities as ShedGradingFormValues['quantities']
        ).entries()) {
          if ((row.qty ?? 0) <= 0) continue
          if (row.weight === undefined) {
            ctx.addIssue({
              code: 'custom',
              message: 'Weight per bag is required when quantity is entered.',
              path: ['quantities', index, 'weight'],
            })
          }
        }
      }
      const wastage = value.wastageQuantity
      if (wastage != null && (!Number.isInteger(wastage) || wastage < 0)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Wastage must be a whole number of bags, zero or more.',
          path: ['wastageQuantity'],
        })
      }
    })
}

export const gradingDetailsStepSchema = createGradingDetailsStepSchema()

export function createGradingWizardSchema(
  config: GradingDetailsStepConfig = { requireWeight: false },
) {
  const detailsSchema = createGradingDetailsStepSchema(config)
  return z
    .object({
      gradingDetails: z.custom<ShedGradingFormValues>(),
      charges: chargesStepSchema,
      farmerBilling: farmerBillingStepSchema,
    })
    .superRefine((value, ctx) => {
      const select = selectSourcesStepSchema.safeParse(value.gradingDetails)
      if (!select.success) {
        for (const issue of select.error.issues) {
          ctx.addIssue({
            ...issue,
            path: ['gradingDetails', ...issue.path],
          })
        }
      }
      const details = detailsSchema.safeParse(value.gradingDetails)
      if (!details.success) {
        for (const issue of details.error.issues) {
          ctx.addIssue({
            ...issue,
            path: ['gradingDetails', ...issue.path],
          })
        }
      }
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

export const gradingWizardSchema = createGradingWizardSchema()

export type GradingWizardValues = {
  gradingDetails: ShedGradingFormValues
  charges: z.infer<typeof chargesStepSchema>
  farmerBilling: z.infer<typeof farmerBillingStepSchema>
}

export type GradingWizardPayload = z.output<ReturnType<typeof createGradingWizardSchema>>

export function getFurthestStepIndex(
  values: GradingWizardValues,
  detailsSchema: ReturnType<typeof createGradingDetailsStepSchema> = gradingDetailsStepSchema,
): number {
  if (!selectSourcesStepSchema.safeParse(values.gradingDetails).success) return 0
  if (!detailsSchema.safeParse(values.gradingDetails).success) return 1
  if (!chargesStepSchema.safeParse(values.charges).success) return 2
  if (!farmerBillingStepSchema.safeParse(values.farmerBilling).success) return 3
  return 4
}
