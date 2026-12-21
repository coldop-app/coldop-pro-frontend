import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  chargesDraftSchema,
  migrateChargesDraft,
  migratePersistedDraftCharges,
} from '@/features/incoming/wizard/charges-form'
import { createEmptyReceivingWizardValues } from '@/features/shed/receiving-wizard/options'
import {
  STEPS,
  type ReceivingWizardValues,
  type StepId,
} from '@/features/shed/receiving-wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000

const quantityRowDraftSchema = z.object({
  id: z.string(),
  size: z.string(),
  isExtra: z.boolean(),
  qty: z.number().optional(),
  weight: z.number().optional(),
  bagType: z.string(),
})

const receivingDetailsDraftSchema = z.object({
  tradingLedgerId: z.string(),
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
    receivingDetails: receivingDetailsDraftSchema,
    charges: chargesDraftSchema,
  }),
  step: z.enum(STEPS),
  savedAt: z.number(),
})

type Persisted = z.infer<typeof persistedSchema>

type DraftData = {
  values: ReceivingWizardValues
  step: StepId
  savedAt: number
}

type DraftState = DraftData & {
  saveValues: (values: ReceivingWizardValues) => void
  saveStep: (step: StepId) => void
  reset: () => void
}

const initial: DraftData = {
  values: createEmptyReceivingWizardValues(),
  step: 'receivingDetails',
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

export const useReceivingWizardDraft = create<DraftState>()(
  persist<DraftState, [], [], Persisted>(
    (set) => ({
      ...initial,
      saveValues: (values) => set({ values, savedAt: Date.now() }),
      saveStep: (step) => set({ step }),
      reset: () => set(initial),
    }),
    {
      name: 'receiving-create-draft',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ values, step, savedAt }) => ({
        values: {
          receivingDetails: values.receivingDetails,
          charges: values.charges,
        },
        step,
        savedAt,
      }),
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(migratePersistedDraftCharges(stored))
        if (!result.success || Date.now() - result.data.savedAt > TTL_MS) {
          return current
        }
        const { values, step, savedAt } = result.data
        return {
          ...current,
          values: {
            receivingDetails: {
              ...current.values.receivingDetails,
              ...values.receivingDetails,
              quantities: values.receivingDetails.quantities.map((row) => ({
                ...row,
                bagType: row.bagType === 'LENO' ? 'LENO' : 'JUTE',
                qty: row.qty,
                weight: row.weight,
              })),
            },
            charges: migrateChargesDraft(values.charges),
          },
          step,
          savedAt,
        }
      },
    },
  ),
)

const DRAFT_STORAGE_KEY = 'receiving-create-draft'

export function clearReceivingWizardDraft() {
  useReceivingWizardDraft.getState().reset()
  void useReceivingWizardDraft.persist.clearStorage()
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Ignore blocked storage.
  }
}
