import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { createDefaultIncomingQuantities } from '@/features/incoming/schemas/incoming-form-schema'
import { createEmptyChargesState } from '@/features/incoming/wizard/charges-form'
import type { IncomingWizardValues } from '@/features/incoming/wizard/schema'
import { incomingWizardSchema } from '@/features/incoming/wizard/schema'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'

export function createEmptyIncomingWizardValues(
  commodityId = '',
  bagSizeIds: string[] = [],
  dateIso = new Date().toISOString(),
): IncomingWizardValues {
  return {
    gatePass: {
      manualParchiNumber: '',
      farmerAccountId: '',
      commodity: commodityId,
      variety: '',
      stockFilter: '',
      date: dateIso,
      truckNumber: '',
      quantities: createDefaultIncomingQuantities(bagSizeIds),
      remarks: '',
    },
    charges: createEmptyChargesState(),
    farmerBilling: { selectedIds: [] },
  }
}

export const emptyIncomingWizard = createEmptyIncomingWizardValues()

export const incomingWizardFormOptions = formOptions({
  defaultValues: emptyIncomingWizard,
  validationLogic: revalidateLogic(),
  // Safety net: catches a step that was somehow bypassed.
  validators: { onDynamic: zodFormValidator(incomingWizardSchema) },
})
