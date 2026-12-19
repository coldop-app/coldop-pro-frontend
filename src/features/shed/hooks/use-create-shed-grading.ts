import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { createShedGrading } from '@/features/shed/api'
import { nextDirectEntryToShedNumberQueryKey } from '@/features/shed/hooks/use-next-direct-entry-to-shed-number'
import { nextShedGradingNumberQueryKey } from '@/features/shed/hooks/use-next-shed-grading-number'
import type { CreateShedGradingInput } from '@/features/shed/types'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useCreateShedGrading(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateShedGradingInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createShedGrading(organizationId, input)
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: nextShedGradingNumberQueryKey(organizationId),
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
        title: `Shed grading #${pass.gradingNumber.toLocaleString('en-IN')} created`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not create shed grading'
      toast.add({ type: 'error', title: message })
    },
  })
}
