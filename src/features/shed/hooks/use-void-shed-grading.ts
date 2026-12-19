import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import { voidShedGrading } from '@/features/shed/api'
import { financesOrganizationKey } from '@/features/finances/hooks/query-keys'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'
import { ApiError } from '@/lib/api/client'

export function useVoidShedGrading(organizationId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      shedGradingId,
      reason,
    }: {
      shedGradingId: string
      reason?: string
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return voidShedGrading(organizationId, shedGradingId, { reason })
    },
    onSuccess: (pass) => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: shedDaybookOrgQueryKey(organizationId),
        })
        void queryClient.invalidateQueries({
          queryKey: financesOrganizationKey(organizationId),
        })
      }
      toast.add({
        type: 'success',
        title: `Shed grading #${pass.gradingNumber.toLocaleString('en-IN')} voided`,
      })
    },
    onError: (error) => {
      const message =
        error instanceof ApiError && error.message
          ? error.message
          : 'Could not void shed grading'
      toast.add({ type: 'error', title: message })
    },
  })
}
