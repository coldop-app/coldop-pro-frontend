import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { createEmptyChargesState } from '@/features/incoming/wizard/charges-form'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'
import { createInitialShedGradingValues } from '@/features/shed/schemas/shed-grading-form-types'
import type { GradingWizardValues } from '@/features/shed/grading-wizard/schema'
import { gradingWizardSchema } from '@/features/shed/grading-wizard/schema'

export function createEmptyGradingWizardValues(
  bagSizeIds?: readonly string[],
  dateIso = new Date().toISOString(),
  commodityId = '',
): GradingWizardValues {
  return {
    gradingDetails: {
      ...createInitialShedGradingValues(bagSizeIds, dateIso),
      commodityId,
    },
    charges: createEmptyChargesState(),
    farmerBilling: { selectedIds: [] },
  }
}

export const emptyGradingWizard = createEmptyGradingWizardValues()

export const gradingWizardFormOptions = formOptions({
  defaultValues: emptyGradingWizard,
  validationLogic: revalidateLogic(),
  validators: { onDynamic: zodFormValidator(gradingWizardSchema) },
})
