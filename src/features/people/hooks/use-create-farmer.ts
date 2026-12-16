import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { createFarmer } from '@/features/people/api'
import { farmersQueryKey } from '@/features/people/hooks/use-farmers'
import type { CreateFarmerInput } from '@/features/people/types'
import { ApiError } from '@/lib/api/client'

export function useCreateFarmer() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateFarmerInput) => createFarmer(input),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: [...farmersQueryKey, variables.organizationId],
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create farmer'
      toast.add({ type: 'error', title: message })
    },
  })
}
