import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { voidIncomingGatePass } from '@/features/incoming/api'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { nextGatePassNumberQueryKey } from '@/features/incoming/hooks/use-next-gate-pass-number'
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
          queryKey: nextGatePassNumberQueryKey(organizationId),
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
