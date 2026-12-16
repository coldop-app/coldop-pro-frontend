import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  getFacilityProfile,
  updateFacilityProfile,
} from '@/features/settings/api.ts'
import type { UpdateColdStorageInput } from '@/features/settings/types.ts'
import { settingsListStaleTime } from '@/lib/query-client.ts'
import { useSessionStore } from '@/stores/session-store'

export const facilityProfileQueryKey = ['settings', 'facility-profile'] as const

export function facilityProfileQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: [...facilityProfileQueryKey, organizationId] as const,
    queryFn: () => getFacilityProfile(organizationId),
    staleTime: settingsListStaleTime,
    refetchOnMount: 'always',
  })
}

export function useFacilityProfile(organizationId: string | null) {
  return useQuery({
    ...facilityProfileQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useUpdateFacilityProfile(organizationId: string | null) {
  const queryClient = useQueryClient()
  const activeOrganizationId = useSessionStore(
    (state) => state.activeOrganizationId,
  )
  const resolvedId = organizationId ?? activeOrganizationId

  return useMutation({
    mutationFn: (input: UpdateColdStorageInput) => {
      if (!resolvedId) throw new Error('No cold storage selected')
      return updateFacilityProfile(resolvedId, input)
    },
    onSuccess: (storage) => {
      if (!resolvedId) return
      queryClient.setQueryData(
        facilityProfileQueryOptions(resolvedId).queryKey,
        storage,
      )
      void queryClient.invalidateQueries({ queryKey: ['owner', 'facilities'] })
    },
  })
}
