import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { daybookOrgQueryKey } from '@/features/daybook/hooks/use-daybook-entries'
import { updateIncomingGatePass } from '@/features/incoming/api'
import { incomingGatePassQueryKey } from '@/features/incoming/hooks/use-incoming-gate-pass'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { incomingEditLogsOrgQueryKey } from '@/features/incoming/hooks/use-incoming-edit-logs'
import type { UpdateIncomingGatePassInput } from '@/features/incoming/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { farmerGatePassesOrgQueryKey } from '@/features/people/hooks/use-farmer-gate-passes'
import { ApiError } from '@/lib/api/client'

export function useUpdateIncomingGatePass(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      gatePassId,
      input,
    }: {
      gatePassId: string
      input: UpdateIncomingGatePassInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateIncomingGatePass(organizationId, gatePassId, input)
    },
    onSuccess: (gatePass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: incomingGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: daybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: farmerGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: incomingGatePassQueryKey(organizationId, gatePass.id),
        })
        void queryClient.invalidateQueries({
          queryKey: incomingEditLogsOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Incoming gate pass #${gatePass.gatePassNumber.toLocaleString('en-IN')} updated`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not update incoming gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
