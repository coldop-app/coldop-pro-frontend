import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  chargesDraftSchema,
  migrateChargesDraft,
  migratePersistedDraftCharges,
} from '@/features/incoming/wizard/charges-form'
import { createEmptyGradingWizardValues } from '@/features/shed/grading-wizard/options'
import {
  STEPS,
  type GradingWizardValues,
  type StepId,
} from '@/features/shed/grading-wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000

const selectedSourceDraftSchema = z.object({
  kind: z.enum(['storage_to_shed', 'direct_entry_to_shed']),
  id: z.string(),
})

const quantityRowDraftSchema = z.object({
  size: z.string(),
  isExtra: z.boolean(),
  qty: z.number().optional(),
  // Older drafts stored bag type and kg/bag; ignore them on restore.
  weight: z.number().optional(),
  bagType: z.string().optional(),
})

const gradingDetailsDraftSchema = z.object({
  farmerAccountId: z.string(),
  commodityId: z.string(),
  varietyId: z.string(),
  selectedSources: z.array(selectedSourceDraftSchema),
  date: z.string(),
  manualParchiNumber: z.string(),
  remarks: z.string(),
  quantities: z.array(quantityRowDraftSchema),
  wastageQuantity: z.number().optional(),
})

const persistedSchema = z.object({
  values: z.object({
    gradingDetails: gradingDetailsDraftSchema,
    charges: chargesDraftSchema,
    farmerBilling: z.object({ selectedIds: z.array(z.string()) }),
  }),
  step: z.enum(STEPS),
  savedAt: z.number(),
})

type Persisted = z.infer<typeof persistedSchema>

type DraftData = {
  values: GradingWizardValues
  step: StepId
  savedAt: number
}

type DraftState = DraftData & {
  saveValues: (values: GradingWizardValues) => void
  saveStep: (step: StepId) => void
  reset: () => void
}

const initial: DraftData = {
  values: createEmptyGradingWizardValues(),
  step: 'selectSources',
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

export const useGradingShedWizardDraft = create<DraftState>()(
  persist<DraftState, [], [], Persisted>(
    (set) => ({
      ...initial,
      saveValues: (values) => set({ values, savedAt: Date.now() }),
      saveStep: (step) => set({ step }),
      reset: () => set(initial),
    }),
    {
      name: 'shed-grading-create-draft',
      version: 3,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ values, step, savedAt }) => ({
        values: {
          gradingDetails: values.gradingDetails,
          charges: values.charges,
          farmerBilling: values.farmerBilling,
        },
        step,
        savedAt,
      }),
      migrate: (persisted) => migratePersistedDraftCharges(persisted) as Persisted,
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(migratePersistedDraftCharges(stored))
        if (!result.success || Date.now() - result.data.savedAt > TTL_MS) {
          return current
        }
        const { values, step, savedAt } = result.data
        return {
          ...current,
          values: {
            gradingDetails: {
              ...current.values.gradingDetails,
              ...values.gradingDetails,
              selectedSources: values.gradingDetails.selectedSources,
              quantities: values.gradingDetails.quantities.map((row) => ({
                size: row.size,
                isExtra: row.isExtra,
                qty: row.qty,
              })),
              wastageQuantity: values.gradingDetails.wastageQuantity,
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

const DRAFT_STORAGE_KEY = 'shed-grading-create-draft'

/** Call after a successful submit or user reset — clears memory + localStorage. */
export function clearGradingShedWizardDraft() {
  useGradingShedWizardDraft.getState().reset()
  void useGradingShedWizardDraft.persist.clearStorage()
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore blocked storage.
  }
}
