import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { createDirectEntryToShed } from '@/features/shed/api'
import { nextDirectEntryToShedNumberQueryKey } from '@/features/shed/hooks/use-next-direct-entry-to-shed-number'
import type { CreateDirectEntryToShedInput } from '@/features/shed/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useCreateDirectEntryToShed(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateDirectEntryToShedInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createDirectEntryToShed(organizationId, input)
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: nextDirectEntryToShedNumberQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Direct shed entry #${pass.gatePassNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create direct shed entry'
      toast.add({ type: 'error', title: message })
    },
  })
}
