import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { createEmptyShedWizardValues } from '@/features/shed/wizard/options'
import {
  STEPS,
  type ShedWizardValues,
  type StepId,
} from '@/features/shed/wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000
const MAX_DRAFTS = 20
const STORAGE_KEY = 'shed-create-draft'

const shedDetailsDraftSchema = z.object({
  farmerAccountId: z.string(),
  commodityId: z.string(),
  stockFilterOptionId: z.string(),
  shedOptionId: z.string(),
  date: z.string(),
  manualParchiNumber: z.string(),
  remarks: z.string(),
  allocations: z.record(z.string(), z.number()),
})

const draftSchema = z.object({
  values: z.object({
    shedDetails: shedDetailsDraftSchema,
    charges: z.object({
      selectedIds: z.array(z.string()),
      labourThekedarLedgerId: z.string().nullable(),
    }),
    farmerBilling: z.object({ selectedIds: z.array(z.string()) }),
  }),
  step: z.enum(STEPS),
  savedAt: z.number(),
})

const persistedSchema = z.object({
  drafts: z.record(z.string(), draftSchema),
})

export type ShedWizardDraft = {
  values: ShedWizardValues
  step: StepId
  savedAt: number
}

type DraftState = {
  drafts: Record<string, ShedWizardDraft>
  saveDraft: (key: string, values: ShedWizardValues, step: StepId) => void
  saveStep: (key: string, step: StepId) => void
  clearDraft: (key: string) => void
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

function isFresh(draft: { savedAt: number }, now = Date.now()) {
  return now - draft.savedAt <= TTL_MS
}

function pruneDrafts(drafts: Record<string, ShedWizardDraft>): Record<string, ShedWizardDraft> {
  const entries = Object.entries(drafts)
    .filter(([, draft]) => isFresh(draft))
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_DRAFTS)
  return Object.fromEntries(entries)
}

export function shedDraftKey(organizationId: string, userId: string | null | undefined) {
  return `${organizationId}:${userId ?? 'anon'}`
}

export const useShedWizardDrafts = create<DraftState>()(
  persist(
    (set, get) => ({
      drafts: {},
      saveDraft: (key, values, step) => {
        set({
          drafts: pruneDrafts({
            ...get().drafts,
            [key]: { values, step, savedAt: Date.now() },
          }),
        })
      },
      saveStep: (key, step) => {
        const existing = get().drafts[key]
        if (!existing) return
        set({
          drafts: {
            ...get().drafts,
            [key]: { ...existing, step, savedAt: Date.now() },
          },
        })
      },
      clearDraft: (key) => {
        const { [key]: _, ...rest } = get().drafts
        set({ drafts: rest })
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ drafts: pruneDrafts(state.drafts) }),
      migrate: () => ({ drafts: {} }),
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(stored)
        if (!result.success) return current
        return {
          ...current,
          drafts: pruneDrafts(
            Object.fromEntries(
              Object.entries(result.data.drafts).map(([key, draft]) => [
                key,
                {
                  values: {
                    shedDetails: {
                      ...createEmptyShedWizardValues().shedDetails,
                      ...draft.values.shedDetails,
                      allocations: draft.values.shedDetails.allocations ?? {},
                    },
                    charges: {
                      selectedIds: draft.values.charges.selectedIds,
                      labourThekedarLedgerId:
                        draft.values.charges.labourThekedarLedgerId ?? null,
                    },
                    farmerBilling: draft.values.farmerBilling,
                  },
                  step: draft.step,
                  savedAt: draft.savedAt,
                } satisfies ShedWizardDraft,
              ]),
            ),
          ),
        }
      },
    },
  ),
)

export function readShedWizardDraft(key: string): ShedWizardDraft | null {
  const draft = useShedWizardDrafts.getState().drafts[key]
  if (!draft || !isFresh(draft)) return null
  return draft
}

export function hasMeaningfulDraft(
  draft: ShedWizardDraft | null,
): draft is ShedWizardDraft {
  if (!draft) return false
  const { shedDetails, charges, farmerBilling } = draft.values
  return (
    shedDetails.farmerAccountId !== '' ||
    shedDetails.shedOptionId !== '' ||
    charges.selectedIds.length > 0 ||
    farmerBilling.selectedIds.length > 0 ||
    Object.values(shedDetails.allocations).some((qty) => qty > 0)
  )
}

export function clearShedWizardDraft(key: string) {
  useShedWizardDrafts.getState().clearDraft(key)
}
