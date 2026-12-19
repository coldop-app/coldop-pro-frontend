import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { createEmptyChargesState } from '@/features/incoming/wizard/charges-form'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'
import { createDefaultDirectShedFormValues } from '@/features/shed/schemas/direct-shed-form-schema'
import type { DirectShedWizardValues } from '@/features/shed/direct-wizard/schema'
import { directShedWizardSchema } from '@/features/shed/direct-wizard/schema'

export function createEmptyDirectShedWizardValues(
  dateIso = new Date().toISOString(),
  overrides?: { commodityId?: string; bagSizeIds?: string[] },
): DirectShedWizardValues {
  return {
    directShedDetails: createDefaultDirectShedFormValues({
      date: dateIso,
      commodityId: overrides?.commodityId,
      bagSizeIds: overrides?.bagSizeIds,
    }),
    charges: createEmptyChargesState(),
    farmerBilling: { selectedIds: [] },
  }
}

export const emptyDirectShedWizard = createEmptyDirectShedWizardValues()

export const directShedWizardFormOptions = formOptions({
  defaultValues: emptyDirectShedWizard,
  validationLogic: revalidateLogic(),
  validators: { onDynamic: zodFormValidator(directShedWizardSchema) },
})
