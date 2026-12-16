import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createStockFilterOption,
  deleteStockFilterOption,
  updateStockFilterOption,
} from '@/features/settings/api.ts'
import { facilityPreferencesQueryKey } from '@/features/settings/hooks/use-facility-preferences.ts'
import type {
  ColdStoragePreferences,
  CreateStockFilterOptionInput,
  StockFilterOption,
  UpdateStockFilterOptionInput,
} from '@/features/settings/types.ts'

function useUpdateStockFilterOptionList(organizationId: string | null) {
  const queryClient = useQueryClient()

  return (update: (options: StockFilterOption[]) => StockFilterOption[]) => {
    if (!organizationId) return
    queryClient.setQueryData<ColdStoragePreferences | null>(
      facilityPreferencesQueryKey(organizationId),
      (current) => {
        if (!current) return current
        return { ...current, stockFilterOptions: update(current.stockFilterOptions) }
      },
    )
  }
}

export function useCreateStockFilterOption(organizationId: string | null) {
  const updateList = useUpdateStockFilterOptionList(organizationId)

  return useMutation({
    mutationFn: (input: CreateStockFilterOptionInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createStockFilterOption(organizationId, input)
    },
    onSuccess: (option) => {
      updateList((options) => [...options, option])
    },
  })
}

export function useUpdateStockFilterOption(organizationId: string | null) {
  const updateList = useUpdateStockFilterOptionList(organizationId)

  return useMutation({
    mutationFn: ({
      optionId,
      input,
    }: {
      optionId: string
      input: UpdateStockFilterOptionInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateStockFilterOption(organizationId, optionId, input)
    },
    onSuccess: (option) => {
      updateList((options) =>
        options.map((item) => (item.id === option.id ? option : item)),
      )
    },
  })
}

export function useDeleteStockFilterOption(organizationId: string | null) {
  const updateList = useUpdateStockFilterOptionList(organizationId)

  return useMutation({
    mutationFn: (optionId: string) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteStockFilterOption(organizationId, optionId)
    },
    onSuccess: (_result, optionId) => {
      updateList((options) => options.filter((item) => item.id !== optionId))
    },
  })
}
