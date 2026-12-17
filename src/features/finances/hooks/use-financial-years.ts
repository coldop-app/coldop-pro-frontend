import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { toast } from '@/components/ui/toast'
import {
  closeFinancialYear,
  createFinancialYear,
  ensureCurrentFinancialYear,
  listFinancialYears,
} from '@/features/finances/api'
import { toastMutationError } from '@/features/finances/hooks/mutation-error'
import {
  financesOrganizationKey,
  financialYearsQueryKey,
} from '@/features/finances/hooks/query-keys'
import type { CreateFinancialYearInput } from '@/features/finances/types'
import { settingsListStaleTime } from '@/lib/query-client'

export function financialYearsQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: financialYearsQueryKey(organizationId),
    queryFn: () => listFinancialYears(organizationId),
    staleTime: settingsListStaleTime,
  })
}

export function useFinancialYears(organizationId: string) {
  return useQuery(financialYearsQueryOptions(organizationId))
}

export function useEnsureCurrentFinancialYear(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => ensureCurrentFinancialYear(organizationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: financialYearsQueryKey(organizationId),
      })
    },
    onError: (error) => toastMutationError(error, 'Could not open the financial year'),
  })
}

export function useCreateFinancialYear(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateFinancialYearInput) =>
      createFinancialYear(organizationId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: financialYearsQueryKey(organizationId),
      })
      toast.add({ type: 'success', title: 'Financial year created' })
    },
    onError: (error) => toastMutationError(error, 'Could not create financial year'),
  })
}

export function useCloseFinancialYear(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (financialYearId: string) =>
      closeFinancialYear(organizationId, financialYearId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: financesOrganizationKey(organizationId),
      })
      toast.add({ type: 'success', title: 'Financial year closed' })
    },
    onError: (error) => toastMutationError(error, 'Could not close financial year'),
  })
}
