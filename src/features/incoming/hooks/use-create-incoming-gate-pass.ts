import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { daybookOrgQueryKey } from '@/features/daybook/hooks/use-daybook-entries'
import { createIncomingGatePass } from '@/features/incoming/api'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { nextGatePassNumberQueryKey } from '@/features/incoming/hooks/use-next-gate-pass-number'
import type { CreateIncomingGatePassInput } from '@/features/incoming/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { farmerGatePassesOrgQueryKey } from '@/features/people/hooks/use-farmer-gate-passes'
import { ApiError } from '@/lib/api/client'

export function useCreateIncomingGatePass(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateIncomingGatePassInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createIncomingGatePass(organizationId, input)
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
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Incoming gate pass #${gatePass.gatePassNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create incoming gate pass'
      toast.add({ type: 'error', title: message })
    },
  })
}
