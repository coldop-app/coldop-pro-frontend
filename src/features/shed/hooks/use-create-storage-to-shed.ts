import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { createStorageToShed } from '@/features/shed/api'
import { nextStorageToShedNumberQueryKey } from '@/features/shed/hooks/use-next-storage-to-shed-number'
import type { CreateStorageToShedInput } from '@/features/shed/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useCreateStorageToShed(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStorageToShedInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createStorageToShed(organizationId, input)
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: incomingGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: nextStorageToShedNumberQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Shed gate pass #${pass.gatePassNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create shed gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
