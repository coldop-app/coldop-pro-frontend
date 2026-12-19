import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { updateStorageToShed } from '@/features/shed/api'
import { storageToShedEditLogsOrgQueryKey } from '@/features/shed/hooks/use-storage-to-shed-edit-logs'
import { storageToShedQueryKey } from '@/features/shed/hooks/use-storage-to-shed'
import type { UpdateStorageToShedInput } from '@/features/shed/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useUpdateStorageToShed(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      storageToShedId,
      input,
    }: {
      storageToShedId: string
      input: UpdateStorageToShedInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateStorageToShed(organizationId, storageToShedId, input)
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
          queryKey: storageToShedQueryKey(organizationId, pass.id),
        })
        void queryClient.invalidateQueries({
          queryKey: storageToShedEditLogsOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Shed gate pass #${pass.gatePassNumber.toLocaleString('en-IN')} updated`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not update shed gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
