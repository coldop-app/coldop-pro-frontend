import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { daybookOrgQueryKey } from '@/features/daybook/hooks/use-daybook-entries'
import { voidIncomingGatePass } from '@/features/incoming/api'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { nextGatePassNumberQueryKey } from '@/features/incoming/hooks/use-next-gate-pass-number'
import { outgoingGatePassesOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-passes'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { farmerGatePassesOrgQueryKey } from '@/features/people/hooks/use-farmer-gate-passes'
import { ApiError } from '@/lib/api/client'

export function useVoidIncomingGatePass(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      gatePassId,
      reason,
    }: {
      gatePassId: string
      reason?: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return voidIncomingGatePass(organizationId, gatePassId, { reason })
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
          queryKey: nextGatePassNumberQueryKey(organizationId),
        })
        // Transfer void also voids the paired outgoing pass.
        void queryClient.invalidateQueries({
          queryKey: outgoingGatePassesOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Gate pass #${gatePass.gatePassNumber.toLocaleString('en-IN')} voided`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not void gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
