import {
  toCreateOutgoingGatePassInput,
  type ToCreateOutgoingGatePassInputOptions,
} from '@/features/outgoing/utils/to-create-outgoing-gate-pass-input'
import type { OutgoingFormValues, UpdateOutgoingGatePassInput } from '@/features/outgoing/types'

/** Map validated wizard values to the PATCH body (same shape as create). */
export function toUpdateOutgoingGatePassInput(
  values: OutgoingFormValues,
  options: ToCreateOutgoingGatePassInputOptions,
): UpdateOutgoingGatePassInput {
  return toCreateOutgoingGatePassInput(values, options)
}
