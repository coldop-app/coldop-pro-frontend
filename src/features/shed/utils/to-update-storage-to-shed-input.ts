import {
  toCreateStorageToShedInput,
  type ToCreateStorageToShedInputOptions,
} from '@/features/shed/utils/to-create-storage-to-shed-input'
import type { ShedFormValues, UpdateStorageToShedInput } from '@/features/shed/types'

/** Map validated wizard values to the PATCH body (same shape as create). */
export function toUpdateStorageToShedInput(
  values: ShedFormValues,
  options: ToCreateStorageToShedInputOptions,
): UpdateStorageToShedInput {
  return toCreateStorageToShedInput(values, options)
}
