import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { daybookOrgQueryKey } from '@/features/daybook/hooks/use-daybook-entries'
import { incomingGatePassesOrgQueryKey } from '@/features/incoming/hooks/use-incoming-gate-passes'
import { outgoingGatePassesOrgQueryKey } from '@/features/outgoing/hooks/use-outgoing-gate-passes'
import { farmerGatePassesOrgQueryKey } from '@/features/people/hooks/use-farmer-gate-passes'
import { createStockTransfer } from '@/features/transfer-stock/api'
import { stockTransfersOrgQueryKey } from '@/features/transfer-stock/hooks/use-stock-transfers'
import type { CreateStockTransferInput } from '@/features/transfer-stock/types'
import { ApiError } from '@/lib/api/client'

export function useCreateStockTransfer(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStockTransferInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createStockTransfer(organizationId, input)
    },
    onSuccess: (transfer) => {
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
          queryKey: stockTransfersOrgQueryKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Stock transfer #${transfer.transferNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create stock transfer'
      toast.add({ type: 'error', title: message })
    },
  })
}
