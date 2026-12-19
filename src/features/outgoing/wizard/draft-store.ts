import { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import {
  chargesDraftSchema,
  migrateChargesDraft,
  migratePersistedDraftCharges,
} from '@/features/incoming/wizard/charges-form'
import { STEPS, type OutgoingWizardValues, type StepId } from '@/features/outgoing/wizard/schema'

const TTL_MS = 7 * 24 * 60 * 60 * 1000
const MAX_DRAFTS = 20
const STORAGE_KEY = 'outgoing-create-draft'

const outgoingDetailsDraftSchema = z.object({
  farmerAccountId: z.string(),
  commodityId: z.string(),
  stockFilterOptionId: z.string(),
  date: z.string(),
  manualParchiNumber: z.string(),
  truckNumber: z.string(),
  fromLocation: z.string(),
  toLocation: z.string(),
  remarks: z.string(),
  allocations: z.record(z.string(), z.number()),
})

const draftSchema = z.object({
  values: z.object({
    outgoingDetails: outgoingDetailsDraftSchema,
    charges: chargesDraftSchema,
    farmerBilling: z.object({ selectedIds: z.array(z.string()) }),
  }),
  step: z.enum(STEPS),
  savedAt: z.number(),
})

const persistedSchema = z.object({
  drafts: z.record(z.string(), draftSchema),
})

export type OutgoingWizardDraft = {
  values: OutgoingWizardValues
  step: StepId
  savedAt: number
}

type DraftState = {
  /** Keyed by `outgoingDraftKey(organizationId, userId)`. */
  drafts: Record<string, OutgoingWizardDraft>
  saveDraft: (key: string, values: OutgoingWizardValues, step: StepId) => void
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

function pruneDrafts(drafts: Record<string, OutgoingWizardDraft>) {
  const now = Date.now()
  const live = Object.entries(drafts)
    .filter(([, draft]) => isFresh(draft, now))
    .sort(([, a], [, b]) => b.savedAt - a.savedAt)
    .slice(0, MAX_DRAFTS)
  return Object.fromEntries(live)
}

/** One draft per cold storage and signed-in user. */
export function outgoingDraftKey(organizationId: string, userId: string | null | undefined) {
  return `${organizationId}:${userId ?? 'anonymous'}`
}

export const useOutgoingWizardDrafts = create<DraftState>()(
  persist<DraftState, [], [], { drafts: Record<string, OutgoingWizardDraft> }>(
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
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ drafts }) => ({ drafts }),
      migrate: (persisted) => migratePersistedDraftCharges(persisted) as { drafts: Record<string, OutgoingWizardDraft> },
      merge: (stored, current) => {
        const result = persistedSchema.safeParse(migratePersistedDraftCharges(stored))
        if (!result.success) return current
        const drafts = Object.fromEntries(
          Object.entries(result.data.drafts).map(([key, draft]) => [
            key,
            {
              ...draft,
              values: {
                ...draft.values,
                charges: migrateChargesDraft(draft.values.charges),
              },
            },
          ]),
        )
        return { ...current, drafts: pruneDrafts(drafts) }
      },
    },
  ),
)

/** Fresh, valid draft for this org + user, or null. */
export function readOutgoingWizardDraft(key: string): OutgoingWizardDraft | null {
  const draft = useOutgoingWizardDrafts.getState().drafts[key]
  if (!draft || !isFresh(draft)) return null
  return draft
}

/** True when the draft holds anything worth restoring. */
export function hasMeaningfulDraft(
  draft: OutgoingWizardDraft | null,
): draft is OutgoingWizardDraft {
  if (!draft) return false
  const { outgoingDetails, charges, farmerBilling } = draft.values
  return (
    outgoingDetails.farmerAccountId !== '' ||
    outgoingDetails.manualParchiNumber.trim() !== '' ||
    outgoingDetails.truckNumber.trim() !== '' ||
    outgoingDetails.fromLocation.trim() !== '' ||
    outgoingDetails.toLocation.trim() !== '' ||
    outgoingDetails.remarks.trim() !== '' ||
    charges.selectedIds.length > 0 ||
    farmerBilling.selectedIds.length > 0 ||
    Object.values(outgoingDetails.allocations).some((qty) => qty > 0)
  )
}

/** Call after a successful submit or an explicit reset. */
export function clearOutgoingWizardDraft(key: string) {
  useOutgoingWizardDrafts.getState().clearDraft(key)
}
