import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { createEmptyChargesState } from '@/features/incoming/wizard/charges-form'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'
import { createDefaultShedFormValues } from '@/features/shed/schemas/shed-form-schema'
import type { ShedWizardValues } from '@/features/shed/wizard/schema'
import { shedWizardSchema } from '@/features/shed/wizard/schema'

export function createEmptyShedWizardValues(
  dateIso = new Date().toISOString(),
): ShedWizardValues {
  return {
    shedDetails: createDefaultShedFormValues({ date: dateIso }),
    charges: createEmptyChargesState(),
    farmerBilling: { selectedIds: [] },
  }
}

export const emptyShedWizard = createEmptyShedWizardValues()

export const shedWizardFormOptions = formOptions({
  defaultValues: emptyShedWizard,
  validationLogic: revalidateLogic(),
  validators: { onDynamic: zodFormValidator(shedWizardSchema) },
})
