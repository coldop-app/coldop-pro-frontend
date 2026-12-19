import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  chargesDraftSchema,
  migrateChargesDraft,
  migratePersistedDraftCharges,
} from '@/features/incoming/wizard/charges-form'
import { createEmptyDirectShedWizardValues } from '@/features/shed/direct-wizard/options'
import {
  STEPS,
  type DirectShedWizardValues,
  type StepId,
} from '@/features/shed/direct-wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000

const quantityRowDraftSchema = z.object({
  id: z.string(),
  size: z.string(),
  isExtra: z.boolean(),
  qty: z.number().optional(),
  weight: z.number().optional(),
  bagType: z.string(),
})

const directShedDetailsDraftSchema = z.object({
  farmerAccountId: z.string(),
  commodityId: z.string(),
  varietyId: z.string(),
  shedOptionId: z.string(),
  date: z.string(),
  manualParchiNumber: z.string(),
  remarks: z.string(),
  quantities: z.array(quantityRowDraftSchema),
})

const persistedSchema = z.object({
  values: z.object({
    directShedDetails: directShedDetailsDraftSchema,
    charges: chargesDraftSchema,
    farmerBilling: z.object({ selectedIds: z.array(z.string()) }),
  }),
  step: z.enum(STEPS),
  savedAt: z.number(),
})

type Persisted = z.infer<typeof persistedSchema>

type DraftData = {
  values: DirectShedWizardValues
  step: StepId
  savedAt: number
}

type DraftState = DraftData & {
  saveValues: (values: DirectShedWizardValues) => void
  saveStep: (step: StepId) => void
  reset: () => void
}

const initial: DraftData = {
  values: createEmptyDirectShedWizardValues(),
  step: 'directShedDetails',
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

export const useDirectShedWizardDraft = create<DraftState>()(
  persist<DraftState, [], [], Persisted>(
    (set) => ({
      ...initial,
      saveValues: (values) => set({ values, savedAt: Date.now() }),
      saveStep: (step) => set({ step }),
      reset: () => set(initial),
    }),
    {
      name: 'direct-shed-create-draft',
      // v2: quantity `weight` is kg per bag (net/avg are derived, not stored).
      version: 3,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ values, step, savedAt }) => ({
        values: {
          directShedDetails: values.directShedDetails,
          charges: values.charges,
          farmerBilling: values.farmerBilling,
        },
        step,
        savedAt,
      }),
      migrate: (persisted, version) => {
        if (version < 2) {
          return {
            values: createEmptyDirectShedWizardValues(),
            step: 'directShedDetails' as const,
            savedAt: 0,
          }
        }
        return migratePersistedDraftCharges(persisted) as Persisted
      },
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(migratePersistedDraftCharges(stored))
        if (!result.success || Date.now() - result.data.savedAt > TTL_MS) {
          return current
        }
        const { values, step, savedAt } = result.data
        return {
          ...current,
          values: {
            directShedDetails: {
              ...current.values.directShedDetails,
              ...values.directShedDetails,
              quantities: values.directShedDetails.quantities.map((row) => ({
                ...row,
                bagType: row.bagType === 'LENO' ? 'LENO' : 'JUTE',
                qty: row.qty,
                weight: row.weight,
              })),
            },
            charges: migrateChargesDraft(values.charges),
            farmerBilling: values.farmerBilling,
          },
          step,
          savedAt,
        }
      },
    },
  ),
)

const DRAFT_STORAGE_KEY = 'direct-shed-create-draft'

/** Call after a successful submit or user reset — clears memory + localStorage. */
export function clearDirectShedWizardDraft() {
  useDirectShedWizardDraft.getState().reset()
  void useDirectShedWizardDraft.persist.clearStorage()
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore blocked storage.
  }
}
