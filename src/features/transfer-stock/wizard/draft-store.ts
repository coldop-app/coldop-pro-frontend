import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { STEPS, type StepId, type TransferWizardValues } from '@/features/transfer-stock/wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000
const MAX_DRAFTS = 20
const STORAGE_KEY = 'stock-transfer-create-draft'

const transferDetailsDraftSchema = z.object({
  fromFarmerAccountId: z.string(),
  toFarmerAccountId: z.string(),
  commodityId: z.string(),
  stockFilterOptionId: z.string(),
  date: z.string(),
  remarks: z.string(),
  allocations: z.record(z.string(), z.number()),
})

const draftSchema = z.object({
  values: z.object({
    transferDetails: transferDetailsDraftSchema,
  }),
  step: z.enum(STEPS),
  savedAt: z.number(),
})

const persistedSchema = z.object({
  drafts: z.record(z.string(), draftSchema),
})

export type TransferWizardDraft = {
  values: TransferWizardValues
  step: StepId
  savedAt: number
}

type DraftState = {
  drafts: Record<string, TransferWizardDraft>
  saveDraft: (key: string, values: TransferWizardValues, step: StepId) => void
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

function pruneDrafts(drafts: Record<string, TransferWizardDraft>) {
  const now = Date.now()
  const live = Object.entries(drafts)
    .filter(([, draft]) => isFresh(draft, now))
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_DRAFTS)
  return Object.fromEntries(live)
}

export function transferDraftKey(organizationId: string, userId: string | null | undefined) {
  return `${organizationId}:${userId ?? 'anonymous'}`
}

export const useTransferWizardDrafts = create<DraftState>()(
  persist<DraftState, [], [], { drafts: Record<string, TransferWizardDraft> }>(
    (set) => ({
      drafts: {},
      saveDraft: (key, values, step) =>
        set((state) => ({
          drafts: pruneDrafts({
            ...state.drafts,
            [key]: { values, step, savedAt: Date.now() },
          }),
        })),
      saveStep: (key, step) =>
        set((state) => {
          const existing = state.drafts[key]
          if (!existing || existing.step === step) return state
          return { drafts: { ...state.drafts, [key]: { ...existing, step } } }
        }),
      clearDraft: (key) =>
        set((state) => {
          if (!(key in state.drafts)) return state
          const { [key]: _removed, ...rest } = state.drafts
          return { drafts: rest }
        }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ drafts }) => ({ drafts }),
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(stored)
        if (!result.success) return current
        return { ...current, drafts: pruneDrafts(result.data.drafts) }
      },
    },
  ),
)

export function readTransferWizardDraft(key: string): TransferWizardDraft | null {
  const draft = useTransferWizardDrafts.getState().drafts[key]
  if (!draft || !isFresh(draft)) return null
  return draft
}

export function hasMeaningfulDraft(
  draft: TransferWizardDraft | null,
): draft is TransferWizardDraft {
  if (!draft) return false
  const { transferDetails } = draft.values
  return (
    transferDetails.fromFarmerAccountId !== '' ||
    transferDetails.toFarmerAccountId !== '' ||
    transferDetails.remarks.trim() !== '' ||
    Object.values(transferDetails.allocations).some((qty) => qty > 0)
  )
}

export function clearTransferWizardDraft(key: string) {
  useTransferWizardDrafts.getState().clearDraft(key)
}
