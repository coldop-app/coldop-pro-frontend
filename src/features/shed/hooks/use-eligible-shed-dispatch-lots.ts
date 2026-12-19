import { queryOptions, useQuery } from '@tanstack/react-query'
import { listEligibleShedDispatchLots } from '@/features/shed/api'
import type { ShedDispatchKind } from '@/features/shed/types'

export function eligibleShedDispatchLotsQueryKey(
  organizationId: string,
  dispatchKind: ShedDispatchKind,
  farmerAccountId: string | null,
) {
  return [
    'shed',
    'shed-dispatch',
    'eligible-lots',
    organizationId,
    dispatchKind,
    farmerAccountId,
  ] as const
}

export function eligibleShedDispatchLotsQueryOptions(
  organizationId: string,
  dispatchKind: ShedDispatchKind,
  farmerAccountId: string | null,
) {
  return queryOptions({
    queryKey: eligibleShedDispatchLotsQueryKey(
      organizationId,
      dispatchKind,
      farmerAccountId,
    ),
    queryFn: () =>
      listEligibleShedDispatchLots(organizationId, {
        dispatchKind,
        ...(dispatchKind === 'farmer' && farmerAccountId
          ? { farmerAccountId }
          : {}),
      }),
    staleTime: 15_000,
  })
}

export function useEligibleShedDispatchLots(
  organizationId: string | null,
  dispatchKind: ShedDispatchKind,
  farmerAccountId: string | null | undefined,
) {
  const farmerId = farmerAccountId?.trim() || null
  const enabled =
    Boolean(organizationId) &&
    (dispatchKind === 'owner' || (dispatchKind === 'farmer' && Boolean(farmerId)))

  return useQuery({
    ...eligibleShedDispatchLotsQueryOptions(
      organizationId ?? '',
      dispatchKind,
      dispatchKind === 'farmer' ? farmerId : null,
    ),
    enabled,
  })
}
