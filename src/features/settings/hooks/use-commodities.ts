import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createCommodity,
  createCommoditySize,
  createCommodityVariety,
  deleteCommodity,
  deleteCommoditySize,
  deleteCommodityVariety,
  listCommodities,
  updateCommodity,
  updateCommoditySize,
  updateCommodityVariety,
} from '@/features/settings/api.ts'
import type {
  Commodity,
  CommodityNameInput,
  UpdateCommodityInput,
} from '@/features/settings/types.ts'
import { settingsListStaleTime } from '@/lib/query-client.ts'

export function commoditiesQueryKey(organizationId: string) {
  return ['settings', 'commodities', organizationId] as const
}

export function commoditiesQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: commoditiesQueryKey(organizationId),
    queryFn: () => listCommodities(organizationId),
    staleTime: settingsListStaleTime,
  })
}

function useUpdateCommodityList(organizationId: string | null) {
  const queryClient = useQueryClient()

  return (update: (commodities: Commodity[]) => Commodity[]) => {
    if (!organizationId) return
    queryClient.setQueryData<Commodity[]>(
      commoditiesQueryKey(organizationId),
      (current) => (current ? update(current) : current),
    )
  }
}

export function useCommodities(organizationId: string | null) {
  return useQuery({
    ...commoditiesQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useCreateCommodity(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: (input: CommodityNameInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createCommodity(organizationId, input)
    },
    onSuccess: (commodity) => {
      updateList((commodities) => [
        ...commodities,
        { ...commodity, varieties: [], sizes: [] },
      ])
    },
  })
}

export function useUpdateCommodity(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      input,
    }: {
      commodityId: string
      input: UpdateCommodityInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateCommodity(organizationId, commodityId, input)
    },
    onSuccess: (commodity) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === commodity.id ? { ...item, ...commodity } : item,
        ),
      )
    },
  })
}

export function useDeleteCommodity(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: (commodityId: string) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteCommodity(organizationId, commodityId)
    },
    onSuccess: (_result, commodityId) => {
      updateList((commodities) =>
        commodities.filter((item) => item.id !== commodityId),
      )
    },
  })
}

export function useCreateCommodityVariety(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      input,
    }: {
      commodityId: string
      input: CommodityNameInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createCommodityVariety(organizationId, commodityId, input)
    },
    onSuccess: (variety) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === variety.commodityId
            ? { ...item, varieties: [...item.varieties, variety] }
            : item,
        ),
      )
    },
  })
}

export function useUpdateCommodityVariety(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      varietyId,
      input,
    }: {
      commodityId: string
      varietyId: string
      input: UpdateCommodityInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateCommodityVariety(
        organizationId,
        commodityId,
        varietyId,
        input,
      )
    },
    onSuccess: (variety) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === variety.commodityId
            ? {
                ...item,
                varieties: item.varieties.map((current) =>
                  current.id === variety.id ? variety : current,
                ),
              }
            : item,
        ),
      )
    },
  })
}

export function useDeleteCommodityVariety(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      varietyId,
    }: {
      commodityId: string
      varietyId: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteCommodityVariety(organizationId, commodityId, varietyId)
    },
    onSuccess: (_result, { commodityId, varietyId }) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === commodityId
            ? {
                ...item,
                varieties: item.varieties.filter(
                  (variety) => variety.id !== varietyId,
                ),
              }
            : item,
        ),
      )
    },
  })
}

export function useCreateCommoditySize(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      input,
    }: {
      commodityId: string
      input: CommodityNameInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createCommoditySize(organizationId, commodityId, input)
    },
    onSuccess: (size) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === size.commodityId
            ? { ...item, sizes: [...item.sizes, size] }
            : item,
        ),
      )
    },
  })
}

export function useUpdateCommoditySize(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      sizeId,
      input,
    }: {
      commodityId: string
      sizeId: string
      input: UpdateCommodityInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateCommoditySize(organizationId, commodityId, sizeId, input)
    },
    onSuccess: (size) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === size.commodityId
            ? {
                ...item,
                sizes: item.sizes.map((current) =>
                  current.id === size.id ? size : current,
                ),
              }
            : item,
        ),
      )
    },
  })
}

export function useDeleteCommoditySize(organizationId: string | null) {
  const updateList = useUpdateCommodityList(organizationId)
  return useMutation({
    mutationFn: ({
      commodityId,
      sizeId,
    }: {
      commodityId: string
      sizeId: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteCommoditySize(organizationId, commodityId, sizeId)
    },
    onSuccess: (_result, { commodityId, sizeId }) => {
      updateList((commodities) =>
        commodities.map((item) =>
          item.id === commodityId
            ? {
                ...item,
                sizes: item.sizes.filter((size) => size.id !== sizeId),
              }
            : item,
        ),
      )
    },
  })
}
