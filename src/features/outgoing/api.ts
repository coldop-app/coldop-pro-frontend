import type {
  CreateOutgoingGatePassInput,
  ListOutgoingGatePassEditLogsParams,
  OutgoingGatePassDetails,
  OutgoingGatePassEditLogPage,
  UpdateOutgoingGatePassInput,
  VoidOutgoingGatePassInput,
} from '@/features/outgoing/types'
import { api } from '@/lib/api/client'

const facilityBase = '/api/v1/owner/facility'
const gatePassesPath = `${facilityBase}/outgoing-gate-passes`

export type ListOutgoingGatePassEditLogsRequest = ListOutgoingGatePassEditLogsParams & {
  cursor?: string
}

export async function getOutgoingGatePass(
  organizationId: string,
  gatePassId: string,
): Promise<OutgoingGatePassDetails> {
  const { data } = await api.get<OutgoingGatePassDetails>(
    `${gatePassesPath}/${encodeURIComponent(gatePassId)}`,
    { params: { organizationId } },
  )
  return data
}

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

export async function updateOutgoingGatePass(
  organizationId: string,
  gatePassId: string,
  input: UpdateOutgoingGatePassInput,
): Promise<OutgoingGatePassDetails> {
  const { data } = await api.patch<OutgoingGatePassDetails>(
    `${gatePassesPath}/${encodeURIComponent(gatePassId)}`,
    { ...input, organizationId },
  )
  return data
}

export async function voidOutgoingGatePass(
  organizationId: string,
  gatePassId: string,
  input: VoidOutgoingGatePassInput = {},
): Promise<OutgoingGatePassDetails> {
  const reason = input.reason?.trim()
  const { data } = await api.post<OutgoingGatePassDetails>(
    `${gatePassesPath}/${encodeURIComponent(gatePassId)}/void`,
    { organizationId, ...(reason ? { reason } : {}) },
  )
  return data
}

export async function listOutgoingGatePassEditLogs(
  organizationId: string,
  request: ListOutgoingGatePassEditLogsRequest = {},
): Promise<OutgoingGatePassEditLogPage> {
  const { gatePassId, limit, cursor } = request
  const { data } = await api.get<OutgoingGatePassEditLogPage>(`${gatePassesPath}/edit-logs`, {
    params: {
      organizationId,
      gatePassId,
      limit,
      cursor,
    },
  })
  return data
}
