import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { voidShedDispatch } from '@/features/shed/api'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useVoidShedDispatch(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      shedDispatchId,
      reason,
    }: {
      shedDispatchId: string
      reason?: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return voidShedDispatch(organizationId, shedDispatchId, { reason })
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: ['shed', 'shed-dispatch', 'eligible-lots', organizationId],
        })
      }
      toast.add({
        type: 'success',
        title: `Shed dispatch #${pass.dispatchNumber.toLocaleString('en-IN')} voided`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not void shed dispatch'
      toast.add({ type: 'error', title: message })
    },
  })
}
