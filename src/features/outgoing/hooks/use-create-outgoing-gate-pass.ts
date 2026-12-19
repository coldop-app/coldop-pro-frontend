import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { daybookOrgQueryKey } from '@/features/daybook/hooks/use-daybook-entries'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { createOutgoingGatePass } from '@/features/outgoing/api'
import { outgoingGatePassesOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-passes'
import type { CreateOutgoingGatePassInput } from '@/features/outgoing/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { farmerGatePassesOrgQueryKey } from '@/features/people/hooks/use-farmer-gate-passes'
import { ApiError } from '@/lib/api/client'

export function useCreateOutgoingGatePass(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateOutgoingGatePassInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createOutgoingGatePass(organizationId, input)
    },
    onSuccess: (gatePass) => {
      if (organizationId) {
        // Source lot currentQuantity changed — refresh incoming stock.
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
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Outgoing gate pass #${gatePass.gatePassNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create outgoing gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
