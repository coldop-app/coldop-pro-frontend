import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'

type UseStorageGatePassesForFarmerResult = {
  data: StorageGatePass[]
  isLoading: boolean
  error: Error | null
}

/**
 * Stub farmer fetch for when `passesOverride` is not provided.
 * Shed create always supplies `passesOverride` from the parent list/filter pipeline.
 */
export function useStorageGatePassesForFarmer(
  _farmerStorageLinkId: string,
): UseStorageGatePassesForFarmerResult {
  return {
    data: [],
    isLoading: false,
    error: null,
  }
}
