import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import {
  getColdStoragePreferences,
  updateColdStoragePreferences,
} from '@/features/settings/api.ts'
import type {
  ColdStoragePreferences,
  UpdateColdStoragePreferencesInput,
} from '@/features/settings/types.ts'
import { ApiError } from '@/lib/api/client.ts'
import { settingsListStaleTime } from '@/lib/query-client.ts'

export function facilityPreferencesQueryKey(organizationId: string) {
  return ['settings', 'preferences', organizationId] as const
}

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

function preferencesSavedTitle(input: UpdateColdStoragePreferencesInput) {
  if (input.customMarkaEnabled === true) return 'Custom marka turned on'
  if (input.customMarkaEnabled === false) return 'Custom marka turned off'
  if ('markaFormat' in input) return 'Marka format updated'
  if (input.stockFilterEnabled === true) return 'Stock filter turned on'
  if (input.stockFilterEnabled === false) return 'Stock filter turned off'
  if (input.shedEnabled === true) return 'Shed turned on'
  if (input.shedEnabled === false) return 'Shed turned off'
  if (input.configureFarmerBilling === true) return 'Farmer billing turned on'
  if (input.configureFarmerBilling === false) return 'Farmer billing turned off'
  if (input.enableWeightTracking === true) return 'Weight tracking turned on'
  if (input.enableWeightTracking === false) return 'Weight tracking turned off'
  return 'Preferences updated'
}

export function facilityPreferencesQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: facilityPreferencesQueryKey(organizationId),
    queryFn: async () =>
      (await getColdStoragePreferences(organizationId)) ?? {
        ...emptyPreferences,
        organizationId,
      },
    staleTime: settingsListStaleTime,
  })
}

export function useFacilityPreferences(organizationId: string | null) {
  return useQuery({
    ...facilityPreferencesQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useUpdateFacilityPreferences(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateColdStoragePreferencesInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateColdStoragePreferences(organizationId, input)
    },
    onMutate: async (input) => {
      if (!organizationId) return { previous: null }
      const key = facilityPreferencesQueryKey(organizationId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous =
        queryClient.getQueryData<ColdStoragePreferences | null>(key)
      queryClient.setQueryData<ColdStoragePreferences | null>(key, {
        ...(previous ?? { ...emptyPreferences, organizationId }),
        ...input,
      })
      return { previous }
    },
    onError: (error, _input, context) => {
      if (organizationId && context) {
        queryClient.setQueryData(
          facilityPreferencesQueryKey(organizationId),
          context.previous,
        )
      }
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not save preferences'
      toast.add({ type: 'error', title: message })
    },
    onSuccess: (preferences, input) => {
      if (!organizationId) return
      queryClient.setQueryData<ColdStoragePreferences | null>(
        facilityPreferencesQueryKey(organizationId),
        (current) => ({
          ...preferences,
          stockFilterOptions: current?.stockFilterOptions ?? [],
          shedOptions: current?.shedOptions ?? [],
        }),
      )
      toast.add({ type: 'success', title: preferencesSavedTitle(input) })
    },
  })
}
