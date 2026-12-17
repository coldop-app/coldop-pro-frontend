import { useFacilityPreferences } from '@/features/settings/hooks/use-facility-preferences'
import type { ColdStoragePreferences } from '@/features/settings/types'
import { useSessionStore } from '@/stores/session-store'

const emptyPreferences: ColdStoragePreferences = {
  organizationId: '',
  stockFilterEnabled: false,
  shedEnabled: false,
  customMarkaEnabled: false,
  markaFormat: null,
  configureFarmerBilling: false,
  enableWeightTracking: false,
  updatedAt: '',
  stockFilterOptions: [],
  shedOptions: [],
}

/**
 * Pro-app replacement for the vibe-coded `useColdStoragePreferences` (suspense, org-less).
 * Reads the active organization's preferences via the existing `useFacilityPreferences` hook
 * and falls back to empty defaults while loading, so callers can read `data` synchronously.
 */
export function useTransferStockPreferences(): { data: ColdStoragePreferences } {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const { data } = useFacilityPreferences(organizationId)
  return { data: data ?? emptyPreferences }
}
