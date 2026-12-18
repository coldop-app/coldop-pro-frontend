import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { createShedDispatch } from '@/features/shed/api'
import { nextShedDispatchNumberQueryKey } from '@/features/shed/hooks/use-next-shed-dispatch-number'
import type { CreateShedDispatchInput } from '@/features/shed/types'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useCreateShedDispatch(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateShedDispatchInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createShedDispatch(organizationId, input)
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: nextShedDispatchNumberQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: ['shed', 'shed-dispatch', 'eligible-lots', organizationId],
        })
      }
      toast.add({
        type: 'success',
        title: `Shed dispatch #${pass.dispatchNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create shed dispatch'
      toast.add({ type: 'error', title: message })
    },
  })
}
