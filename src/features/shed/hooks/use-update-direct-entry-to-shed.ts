import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { updateDirectEntryToShed } from '@/features/shed/api'
import { directEntryToShedEditLogsOrgQueryKey } from '@/features/shed/hooks/use-direct-entry-to-shed-edit-logs'
import { directEntryToShedQueryKey } from '@/features/shed/hooks/use-direct-entry-to-shed'
import type { UpdateDirectEntryToShedInput } from '@/features/shed/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useUpdateDirectEntryToShed(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      directEntryToShedId,
      input,
    }: {
      directEntryToShedId: string
      input: UpdateDirectEntryToShedInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateDirectEntryToShed(organizationId, directEntryToShedId, input)
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: directEntryToShedQueryKey(organizationId, pass.id),
        })
        void queryClient.invalidateQueries({
          queryKey: directEntryToShedEditLogsOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Direct shed entry #${pass.gatePassNumber.toLocaleString('en-IN')} updated`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not update direct shed entry'
      toast.add({ type: 'error', title: message })
    },
  })
}
