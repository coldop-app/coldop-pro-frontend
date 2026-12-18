import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  createDefaultShedDispatchFormValues,
  type ShedDispatchFormValues,
} from '@/features/shed/schemas/shed-dispatch-form-schema'
import { DISPATCH_STEPS, type DispatchStepId } from '@/features/shed/dispatch-wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000

const bagLineDraftSchema = z.object({
  id: z.string(),
  sizeId: z.string(),
  sizeLabel: z.string(),
  varietyId: z.string(),
  quantityIssued: z.number().optional(),
})

const valuesDraftSchema = z.object({
  dispatchKind: z.enum(['farmer', 'owner']),
  farmerAccountId: z.string(),
  manualGatePassNo: z.string(),
  date: z.string(),
  from: z.string(),
  to: z.string(),
  truckNumber: z.string(),
  transportCompany: z.string(),
  lsNo: z.string(),
  driverName: z.string(),
  driverMobile: z.string(),
  bagLines: z.array(bagLineDraftSchema),
  netWeight: z.number().optional(),
  remarks: z.string(),
})

const persistedSchema = z.object({
  values: valuesDraftSchema,
  step: z.enum(DISPATCH_STEPS),
  savedAt: z.number(),
})

type Persisted = z.infer<typeof persistedSchema>

type DraftData = {
  values: ShedDispatchFormValues
  step: DispatchStepId
  savedAt: number
}

type DraftState = DraftData & {
  saveValues: (values: ShedDispatchFormValues) => void
  saveStep: (step: DispatchStepId) => void
  reset: () => void
}

const initial: DraftData = {
  values: createDefaultShedDispatchFormValues(),
  step: 'details',
  savedAt: 0,
}

const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value)
    } catch {
      // Keep the in-memory draft.
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name)
    } catch {
      // Ignore blocked storage.
    }
  },
}

export const useShedDispatchWizardDraft = create<DraftState>()(
  persist<DraftState, [], [], Persisted>(
    (set) => ({
      ...initial,
      saveValues: (values) => set({ values, savedAt: Date.now() }),
      saveStep: (step) => set({ step }),
      reset: () => set(initial),
    }),
    {
      name: 'shed-dispatch-create-draft',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ values, step, savedAt }) => ({ values, step, savedAt }),
      migrate: () => ({
        values: createDefaultShedDispatchFormValues(),
        step: 'details' as const,
        savedAt: 0,
      }),
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(stored)
        if (!result.success || Date.now() - result.data.savedAt > TTL_MS) {
          return current
        }
        return {
          ...current,
          values: {
            ...current.values,
            ...result.data.values,
            bagLines: result.data.values.bagLines,
          },
          step: result.data.step,
          savedAt: result.data.savedAt,
        }
      },
    },
  ),
)

const DRAFT_STORAGE_KEY = 'shed-dispatch-create-draft'

/** Call after a successful submit or user reset — clears memory + localStorage. */
export function clearShedDispatchWizardDraft() {
  useShedDispatchWizardDraft.getState().reset()
  void useShedDispatchWizardDraft.persist.clearStorage()
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore blocked storage.
  }
}
