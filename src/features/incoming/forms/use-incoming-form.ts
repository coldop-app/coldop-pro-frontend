import type { ReactFormExtendedApi } from '@tanstack/react-form'
import type { IncomingWizardValues } from '@/features/incoming/wizard/schema'

/**
 * Form API for nested wizard values (quantities section + step children).
 * Validator slots are left undefined so this stays assignable across withForm boundaries.
 */
export type IncomingFormApi = ReactFormExtendedApi<
  IncomingWizardValues,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  undefined,
  unknown
>

export type { IncomingFormValues } from '@/features/incoming/types'
