import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { createEmptyChargesState } from '@/features/incoming/wizard/charges-form'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'
import { createDefaultReceivingFormValues } from '@/features/shed/schemas/receiving-form-schema'
import type { ReceivingWizardValues } from '@/features/shed/receiving-wizard/schema'
import { createReceivingWizardSchema } from '@/features/shed/receiving-wizard/schema'

export function createEmptyReceivingWizardValues(
  dateIso = new Date().toISOString(),
  overrides?: { commodityId?: string; bagSizeIds?: string[] },
): ReceivingWizardValues {
  return {
    receivingDetails: createDefaultReceivingFormValues({
      date: dateIso,
      commodityId: overrides?.commodityId,
      bagSizeIds: overrides?.bagSizeIds,
    }),
    charges: createEmptyChargesState(),
  }
}

export const emptyReceivingWizard = createEmptyReceivingWizardValues()

export const receivingWizardFormOptions = formOptions({
  defaultValues: emptyReceivingWizard,
  validationLogic: revalidateLogic(),
  validators: {
    onDynamic: zodFormValidator(
      createReceivingWizardSchema({ bagSizes: [], requireWeight: false }),
    ),
  },
})
