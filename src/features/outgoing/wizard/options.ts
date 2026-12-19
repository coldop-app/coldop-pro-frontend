import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { createEmptyChargesState } from '@/features/incoming/wizard/charges-form'
import { createDefaultOutgoingFormValues } from '@/features/outgoing/schemas/outgoing-form-schema'
import type { OutgoingWizardValues } from '@/features/outgoing/wizard/schema'
import { outgoingWizardSchema } from '@/features/outgoing/wizard/schema'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'

export function createEmptyOutgoingWizardValues(
  dateIso = new Date().toISOString(),
): OutgoingWizardValues {
  return {
    outgoingDetails: createDefaultOutgoingFormValues({ date: dateIso }),
    charges: createEmptyChargesState(),
    farmerBilling: { selectedIds: [] },
  }
}

export const emptyOutgoingWizard = createEmptyOutgoingWizardValues()

export const outgoingWizardFormOptions = formOptions({
  defaultValues: emptyOutgoingWizard,
  validationLogic: revalidateLogic(),
  // Safety net: catches a step that was somehow bypassed.
  validators: { onDynamic: zodFormValidator(outgoingWizardSchema) },
})
