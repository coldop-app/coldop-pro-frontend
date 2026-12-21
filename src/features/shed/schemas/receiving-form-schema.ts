import * as z from 'zod'
import { recordId } from '@/features/shed/schemas/shed-form-schema'
import {
  createDirectShedFormSchema,
  createDefaultDirectShedFormValues,
  type DirectShedFormSchemaConfig,
  type DirectShedQuantityRow,
} from '@/features/shed/schemas/direct-shed-form-schema'

export type ReceivingFormSchemaConfig = DirectShedFormSchemaConfig

export function createReceivingFormSchema(config: ReceivingFormSchemaConfig) {
  return createDirectShedFormSchema(config)
    .omit({ farmerAccountId: true })
    .extend({
      tradingLedgerId: recordId,
    })
}

export type ReceivingFormValues = z.infer<ReturnType<typeof createReceivingFormSchema>>

export function createDefaultReceivingFormValues(overrides?: {
  commodityId?: string
  date?: string
  bagSizeIds?: string[]
}): ReceivingFormValues {
  const defaults = createDefaultDirectShedFormValues(overrides)
  const { farmerAccountId: _farmerAccountId, ...rest } = defaults
  return {
    ...rest,
    tradingLedgerId: '',
  }
}

export type { DirectShedQuantityRow }
