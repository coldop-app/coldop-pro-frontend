import { z } from 'zod'
import {
  createTransferFormBaseSchema,
  createTransferFormSchema,
  type TransferFormSchemaConfig,
} from '@/features/transfer-stock/schemas/transfer-form-schema'
import type { TransferFormValues } from '@/features/transfer-stock/types'

export const STEPS = ['transferDetails', 'review'] as const
export type StepId = (typeof STEPS)[number]

export const STEP_LABELS: Record<StepId, string> = {
  transferDetails: 'Transfer details',
  review: 'Review and submit',
}

export function createTransferDetailsStepSchema(config: TransferFormSchemaConfig) {
  return createTransferFormSchema(config)
}

export function createTransferWizardSchema(config: TransferFormSchemaConfig) {
  return z.object({
    transferDetails: createTransferDetailsStepSchema(config),
  })
}

export const transferWizardSchema = createTransferWizardSchema({
  requireStockFilter: false,
  availableByAllocationKey: {},
})

export type TransferWizardValues = {
  transferDetails: TransferFormValues
}

export function getFurthestStepIndex(
  values: TransferWizardValues,
  detailsSchema: ReturnType<typeof createTransferFormSchema>,
): number {
  const detailsOk = detailsSchema.safeParse(values.transferDetails).success
  if (!detailsOk) return 0
  return STEPS.length - 1
}

export { createTransferFormBaseSchema }
