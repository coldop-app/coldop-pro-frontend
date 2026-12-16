import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createChamber,
  createFloor,
  deleteChamber,
  deleteFloor,
  listChambersWithFloors,
  updateChamber,
  updateFloor,
} from '@/features/settings/api.ts'
import type {
  ChamberNameInput,
  ChamberWithFloors,
  Floor,
  FloorInput,
  UpdateChamberInput,
  UpdateFloorInput,
} from '@/features/settings/types.ts'
import { nextChamberName } from '@/features/settings/utils/next-chamber-name'
import { settingsListStaleTime } from '@/lib/query-client.ts'

export function chambersQueryKey(organizationId: string) {
  return ['settings', 'chambers', organizationId] as const
}

export function chambersQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: chambersQueryKey(organizationId),
    queryFn: () => listChambersWithFloors(organizationId),
    staleTime: settingsListStaleTime,
  })
}

function useUpdateChamberList(organizationId: string | null) {
  const queryClient = useQueryClient()

  return (update: (groups: ChamberWithFloors[]) => ChamberWithFloors[]) => {
    if (!organizationId) return
    queryClient.setQueryData<ChamberWithFloors[]>(
      chambersQueryKey(organizationId),
      (current) => (current ? update(current) : current),
    )
  }
}

export function useChambers(organizationId: string | null) {
  return useQuery({
    ...chambersQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useCreateChamber(organizationId: string | null) {
  const updateList = useUpdateChamberList(organizationId)
  return useMutation({
    mutationFn: (input: ChamberNameInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createChamber(organizationId, input)
    },
    onSuccess: (chamber) => {
      updateList((groups) => [...groups, { chamber, floors: [] }])
    },
  })
}

export function useUpdateChamber(organizationId: string | null) {
  const updateList = useUpdateChamberList(organizationId)
  return useMutation({
    mutationFn: ({
      chamberId,
      input,
    }: {
      chamberId: string
      input: UpdateChamberInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateChamber(organizationId, chamberId, input)
    },
    onSuccess: (chamber) => {
      updateList((groups) =>
        groups.map((group) =>
          group.chamber.id === chamber.id ? { ...group, chamber } : group,
        ),
      )
    },
  })
}

export function useDeleteChamber(organizationId: string | null) {
  const updateList = useUpdateChamberList(organizationId)
  return useMutation({
    mutationFn: (chamberId: string) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteChamber(organizationId, chamberId)
    },
    onSuccess: (_result, chamberId) => {
      updateList((groups) =>
        groups.filter((group) => group.chamber.id !== chamberId),
      )
    },
  })
}

export function useCreateFloor(organizationId: string | null) {
  const updateList = useUpdateChamberList(organizationId)
  return useMutation({
    mutationFn: ({
      chamberId,
      input,
    }: {
      chamberId: string
      input: FloorInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createFloor(organizationId, chamberId, input)
    },
    onSuccess: (floor) => {
      updateList((groups) =>
        groups.map((group) =>
          group.chamber.id === floor.chamberId
            ? { ...group, floors: [...group.floors, floor] }
            : group,
        ),
      )
    },
  })
}

export function useUpdateFloor(organizationId: string | null) {
  const updateList = useUpdateChamberList(organizationId)
  return useMutation({
    mutationFn: ({
      chamberId,
      floorId,
      input,
    }: {
      chamberId: string
      floorId: string
      input: UpdateFloorInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateFloor(organizationId, chamberId, floorId, input)
    },
    onSuccess: (floor) => {
      updateList((groups) =>
        groups.map((group) =>
          group.chamber.id === floor.chamberId
            ? {
                ...group,
                floors: group.floors.map((current) =>
                  current.id === floor.id ? floor : current,
                ),
              }
            : group,
        ),
      )
    },
  })
}

export function useDeleteFloor(organizationId: string | null) {
  const updateList = useUpdateChamberList(organizationId)
  return useMutation({
    mutationFn: ({
      chamberId,
      floorId,
    }: {
      chamberId: string
      floorId: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteFloor(organizationId, chamberId, floorId)
    },
    onSuccess: (_result, { chamberId, floorId }) => {
      updateList((groups) =>
        groups.map((group) =>
          group.chamber.id === chamberId
            ? {
                ...group,
                floors: group.floors.filter((floor) => floor.id !== floorId),
              }
            : group,
        ),
      )
    },
  })
}

export function useDuplicateChamber(organizationId: string | null) {
  const queryClient = useQueryClient()
  const updateList = useUpdateChamberList(organizationId)

  return useMutation({
    mutationFn: async (source: ChamberWithFloors): Promise<ChamberWithFloors> => {
      if (!organizationId) throw new Error('No cold storage selected')
      const groups =
        queryClient.getQueryData<ChamberWithFloors[]>(
          chambersQueryKey(organizationId),
        ) ?? []
      const name = nextChamberName(
        source.chamber.name ?? '',
        groups.map((group) => group.chamber.name),
      )

      const chamber = await createChamber(organizationId, { name })
      const floors: Floor[] = []

      try {
        for (const floor of source.floors) {
          const created = await createFloor(organizationId, chamber.id, {
            name: floor.name?.trim() || 'Unnamed',
            capacity: floor.capacity,
          })
          floors.push(created)
        }
      } catch (error) {
        await queryClient.invalidateQueries({
          queryKey: chambersQueryKey(organizationId),
        })
        throw error
      }

      return { chamber, floors }
    },
    onSuccess: (group) => {
      updateList((groups) => [...groups, group])
    },
  })
}
