import { z } from 'zod'
import { chargesStepSchema } from '@/features/incoming/wizard/charges-form'
import {
  createReceivingFormSchema,
  type ReceivingFormSchemaConfig,
  type ReceivingFormValues,
} from '@/features/shed/schemas/receiving-form-schema'

export const STEPS = ['receivingDetails', 'charges', 'review'] as const
export type StepId = (typeof STEPS)[number]

export const STEP_LABELS: Record<StepId, string> = {
  receivingDetails: 'Receiving details',
  charges: 'Shed charges',
  review: 'Review and submit',
}

export function createReceivingWizardSchema(config: ReceivingFormSchemaConfig) {
  return z.object({
    receivingDetails: createReceivingFormSchema(config),
    charges: chargesStepSchema,
  })
}

export type ReceivingWizardValues = {
  receivingDetails: ReceivingFormValues
  charges: z.infer<typeof chargesStepSchema>
}

export function getFurthestStepIndex(
  values: ReceivingWizardValues,
  detailsSchema: ReturnType<typeof createReceivingFormSchema>,
): number {
  if (!detailsSchema.safeParse(values.receivingDetails).success) return 0
  if (!chargesStepSchema.safeParse(values.charges).success) return 1
  return 2
}
