import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { daybookOrgQueryKey } from '@/features/daybook/hooks/use-daybook-entries'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { updateOutgoingGatePass } from '@/features/outgoing/api'
import { outgoingEditLogsOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-edit-logs'
import { outgoingGatePassQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-pass'
import { outgoingGatePassesOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-passes'
import type { UpdateOutgoingGatePassInput } from '@/features/outgoing/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { farmerGatePassesOrgQueryKey } from '@/features/people/hooks/use-farmer-gate-passes'
import { ApiError } from '@/lib/api/client'

export function useUpdateOutgoingGatePass(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      gatePassId,
      input,
    }: {
      gatePassId: string
      input: UpdateOutgoingGatePassInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateOutgoingGatePass(organizationId, gatePassId, input)
    },
    onSuccess: (gatePass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: incomingGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: outgoingGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: daybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: farmerGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: outgoingGatePassQueryKey(organizationId, gatePass.id),
        })
        void queryClient.invalidateQueries({
          queryKey: outgoingEditLogsOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Outgoing gate pass #${gatePass.gatePassNumber.toLocaleString('en-IN')} updated`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not update outgoing gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
