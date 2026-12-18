import { queryOptions, useQuery } from '@tanstack/react-query'
import { getShedGrading } from '@/features/shed/api'
import { shedDaybookOrgQueryKey } from '@/features/shed-daybook/hooks/use-shed-daybook-entries'

export function shedGradingQueryKey(organizationId: string, shedGradingId: string) {
  return [...shedDaybookOrgQueryKey(organizationId), 'shed-grading', shedGradingId] as const
}

export function shedGradingQueryOptions(organizationId: string, shedGradingId: string) {
  return queryOptions({
    queryKey: shedGradingQueryKey(organizationId, shedGradingId),
    queryFn: () => getShedGrading(organizationId, shedGradingId),
    staleTime: 15_000,
  })
}

export function useShedGrading(
  organizationId: string | null,
  shedGradingId: string | null | undefined,
) {
  return useQuery({
    ...shedGradingQueryOptions(organizationId ?? '', shedGradingId ?? ''),
    enabled: Boolean(organizationId && shedGradingId),
  })
}
