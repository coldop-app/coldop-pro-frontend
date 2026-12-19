import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { voidDirectEntryToShed } from '@/features/shed/api'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useVoidDirectEntryToShed(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      directEntryToShedId,
      reason,
    }: {
      directEntryToShedId: string
      reason?: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return voidDirectEntryToShed(organizationId, directEntryToShedId, { reason })
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Direct shed entry #${pass.gatePassNumber.toLocaleString('en-IN')} voided`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not void direct shed entry'
      toast.add({ type: 'error', title: message })
    },
  })
}
