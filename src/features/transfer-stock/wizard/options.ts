import { formOptions, revalidateLogic } from '@tanstack/react-form'
import { zodFormValidator } from '@/features/incoming/wizard/zod-validator'
import { createDefaultTransferFormValues } from '@/features/transfer-stock/schemas/transfer-form-schema'
import {
  transferWizardSchema,
  type TransferWizardValues,
} from '@/features/transfer-stock/wizard/schema'

export function createEmptyTransferWizardValues(
  dateIso = new Date().toISOString(),
): TransferWizardValues {
  return {
    transferDetails: createDefaultTransferFormValues({ date: dateIso }),
  }
}

export const emptyTransferWizard = createEmptyTransferWizardValues()

export const transferWizardFormOptions = formOptions({
  defaultValues: emptyTransferWizard,
  validationLogic: revalidateLogic(),
  validators: { onDynamic: zodFormValidator(transferWizardSchema) },
})
