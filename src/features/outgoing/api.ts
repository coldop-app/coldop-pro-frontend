import type {
  CreateOutgoingGatePassInput,
  OutgoingGatePassDetails,
} from '@/features/outgoing/types'
import { api } from '@/lib/api/client'

const facilityBase = '/api/v1/owner/facility'
const gatePassesPath = `${facilityBase}/outgoing-gate-passes`

export async function createOutgoingGatePass(
  organizationId: string,
  input: CreateOutgoingGatePassInput,
): Promise<OutgoingGatePassDetails> {
  const { data } = await api.post<OutgoingGatePassDetails>(gatePassesPath, {
    ...input,
    organizationId,
  })
  return data
}
