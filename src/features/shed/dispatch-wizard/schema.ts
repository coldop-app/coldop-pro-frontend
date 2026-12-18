import {
  shedDispatchFormSchema,
  type ShedDispatchFormValues,
} from '@/features/shed/schemas/shed-dispatch-form-schema'

export const DISPATCH_STEPS = ['details', 'sourceLots', 'review'] as const
export type DispatchStepId = (typeof DISPATCH_STEPS)[number]

export const DISPATCH_STEP_LABELS: Record<DispatchStepId, string> = {
  details: 'Details',
  sourceLots: 'Source lots',
  review: 'Review',
}

/**
 * How far the user may navigate. `allocationsOk` means takes match bag lines
 * and there are no shortfalls.
 */
export function getFurthestDispatchStepIndex(
  values: ShedDispatchFormValues,
  allocationsOk: boolean,
): number {
  if (!shedDispatchFormSchema.safeParse(values).success) return 0
  if (!allocationsOk) return 1
  return 2
}
