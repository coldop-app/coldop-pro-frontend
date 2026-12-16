import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  createCharge,
  deleteCharge,
  listCharges,
  updateCharge,
} from '@/features/settings/api.ts'
import type {
  Charge,
  CreateChargeInput,
  UpdateChargeInput,
} from '@/features/settings/types.ts'
import { settingsListStaleTime } from '@/lib/query-client.ts'

export function chargesQueryKey(organizationId: string) {
  return ['settings', 'charges', organizationId] as const
}

export function chargesQueryOptions(organizationId: string) {
  return queryOptions({
    queryKey: chargesQueryKey(organizationId),
    queryFn: () => listCharges(organizationId),
    staleTime: settingsListStaleTime,
  })
}

function useUpdateChargeList(organizationId: string | null) {
  const queryClient = useQueryClient()

  return (update: (charges: Charge[]) => Charge[]) => {
    if (!organizationId) return
    queryClient.setQueryData<Charge[]>(
      chargesQueryKey(organizationId),
      (current) => (current ? update(current) : current),
    )
  }
}

export function useCharges(organizationId: string | null) {
  return useQuery({
    ...chargesQueryOptions(organizationId ?? ''),
    enabled: Boolean(organizationId),
  })
}

export function useCreateCharge(organizationId: string | null) {
  const updateList = useUpdateChargeList(organizationId)
  return useMutation({
    mutationFn: (input: CreateChargeInput) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return createCharge(organizationId, input)
    },
    onSuccess: (charge) => {
      updateList((charges) => [...charges, charge])
    },
  })
}

export function useUpdateCharge(organizationId: string | null) {
  const updateList = useUpdateChargeList(organizationId)
  return useMutation({
    mutationFn: ({
      chargeId,
      input,
    }: {
      chargeId: string
      input: UpdateChargeInput
    }) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return updateCharge(organizationId, chargeId, input)
    },
    onSuccess: (charge) => {
      updateList((charges) =>
        charges.map((item) => (item.id === charge.id ? charge : item)),
      )
    },
  })
}

export function useDeleteCharge(organizationId: string | null) {
  const updateList = useUpdateChargeList(organizationId)
  return useMutation({
    mutationFn: (chargeId: string) => {
      if (!organizationId) throw new Error('No cold storage selected')
      return deleteCharge(organizationId, chargeId)
    },
    onSuccess: (_result, chargeId) => {
      updateList((charges) => charges.filter((item) => item.id !== chargeId))
    },
  })
}
