import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import {
  cancelVoucher,
  createBankVouchers,
  createVoucher,
  updateVoucher,
} from '@/features/finances/api'
import { toastMutationError } from '@/features/finances/hooks/mutation-error'
import {
  financesReportsKey,
  ledgersQueryKey,
  vouchersRootKey,
} from '@/features/finances/hooks/query-keys'
import type {
  CreateBankVoucherInput,
  CreateVoucherInput,
  UpdateVoucherInput,
} from '@/features/finances/types'

function useInvalidateVoucherRelated(organizationId: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: vouchersRootKey(organizationId) }),
      queryClient.invalidateQueries({ queryKey: ledgersQueryKey(organizationId) }),
      queryClient.invalidateQueries({ queryKey: financesReportsKey(organizationId) }),
    ])
}

export function useCreateVoucher(organizationId: string) {
  const invalidate = useInvalidateVoucherRelated(organizationId)
  return useMutation({
    mutationFn: (input: CreateVoucherInput) => createVoucher(organizationId, input),
    onSuccess: () => {
      void invalidate()
      toast.add({ type: 'success', title: 'Voucher created' })
    },
    onError: (error) => toastMutationError(error, 'Could not create voucher'),
  })
}

export function useCreateBankVouchers(organizationId: string) {
  const invalidate = useInvalidateVoucherRelated(organizationId)
  return useMutation({
    mutationFn: (input: CreateBankVoucherInput) => createBankVouchers(organizationId, input),
    onSuccess: (created) => {
      void invalidate()
      toast.add({
        type: 'success',
        title: created.length === 1 ? 'Voucher created' : `${created.length} vouchers created`,
      })
    },
    onError: (error) => toastMutationError(error, 'Could not create bank voucher'),
  })
}

export function useUpdateVoucher(organizationId: string) {
  const invalidate = useInvalidateVoucherRelated(organizationId)
  return useMutation({
    mutationFn: ({ voucherId, input }: { voucherId: string; input: UpdateVoucherInput }) =>
      updateVoucher(organizationId, voucherId, input),
    onSuccess: () => {
      void invalidate()
      toast.add({ type: 'success', title: 'Voucher updated' })
    },
    onError: (error) => toastMutationError(error, 'Could not update voucher'),
  })
}

export function useCancelVoucher(organizationId: string) {
  const invalidate = useInvalidateVoucherRelated(organizationId)
  return useMutation({
    mutationFn: (voucherId: string) => cancelVoucher(organizationId, voucherId),
    onSuccess: () => {
      void invalidate()
      toast.add({ type: 'success', title: 'Voucher cancelled' })
    },
    onError: (error) => toastMutationError(error, 'Could not cancel voucher'),
  })
}
