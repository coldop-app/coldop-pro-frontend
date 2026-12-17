import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { createLedger, deleteLedger, updateLedger } from '@/features/finances/api'
import { toastMutationError } from '@/features/finances/hooks/mutation-error'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import type { CreateLedgerInput, UpdateLedgerInput } from '@/features/finances/types'

/** Ledger names and openings feed vouchers and every report, so refresh the whole book. */
function useInvalidateBooks(organizationId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({
      queryKey: financesOrganizationKey(organizationId),
    })
}

export function useCreateLedger(organizationId: string) {
  const invalidate = useInvalidateBooks(organizationId)
  return useMutation({
    mutationFn: (input: CreateLedgerInput) => createLedger(organizationId, input),
    onSuccess: () => {
      void invalidate()
      toast.add({ type: 'success', title: 'Ledger created' })
    },
    onError: (error) => toastMutationError(error, 'Could not create ledger'),
  })
}

export function useUpdateLedger(organizationId: string) {
  const invalidate = useInvalidateBooks(organizationId)
  return useMutation({
    mutationFn: ({ ledgerId, input }: { ledgerId: string; input: UpdateLedgerInput }) =>
      updateLedger(organizationId, ledgerId, input),
    onSuccess: () => {
      void invalidate()
      toast.add({ type: 'success', title: 'Ledger updated' })
    },
    onError: (error) => toastMutationError(error, 'Could not update ledger'),
  })
}

export function useDeleteLedger(organizationId: string) {
  const invalidate = useInvalidateBooks(organizationId)
  return useMutation({
    mutationFn: (ledgerId: string) => deleteLedger(organizationId, ledgerId),
    onSuccess: () => {
      void invalidate()
      toast.add({ type: 'success', title: 'Ledger deleted' })
    },
    onError: (error) => toastMutationError(error, 'Could not delete ledger'),
  })
}
