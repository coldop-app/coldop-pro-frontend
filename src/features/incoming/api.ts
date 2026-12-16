import type {
  CreateIncomingGatePassInput,
  IncomingGatePassDetails,
  IncomingGatePassEditLogPage,
  IncomingGatePassPage,
  ListIncomingGatePassEditLogsParams,
  ListIncomingGatePassesParams,
  NextIncomingGatePassNumber,
  ThekedarLedgerDetails,
  UpdateIncomingGatePassInput,
  VoidIncomingGatePassInput,
} from '@/features/incoming/types'
import { api } from '@/lib/api/client'

const facilityBase = '/api/v1/owner/facility'
const gatePassesPath = `${facilityBase}/incoming-gate-passes`

export type ListIncomingGatePassesRequest = ListIncomingGatePassesParams & {
  cursor?: string
}

export type ListIncomingGatePassEditLogsRequest = ListIncomingGatePassEditLogsParams & {
  cursor?: string
}

export async function listIncomingGatePasses(
  organizationId: string,
  request: ListIncomingGatePassesRequest = {},
): Promise<IncomingGatePassPage> {
  const { q, farmerAccountId, status, limit, cursor } = request
  const { data } = await api.get<IncomingGatePassPage>(gatePassesPath, {
    params: {
      organizationId,
      q: q?.trim() || undefined,
      farmerAccountId,
      status,
      limit,
      cursor,
    },
  })
  return data
}

export async function getNextIncomingGatePassNumber(
  organizationId: string,
): Promise<NextIncomingGatePassNumber> {
  const { data } = await api.get<NextIncomingGatePassNumber>(
    `${gatePassesPath}/next-number`,
    { params: { organizationId } },
  )
  return data
}

export async function getIncomingGatePass(
  organizationId: string,
  gatePassId: string,
): Promise<IncomingGatePassDetails> {
  const { data } = await api.get<IncomingGatePassDetails>(
    `${gatePassesPath}/${encodeURIComponent(gatePassId)}`,
    { params: { organizationId } },
  )
  return data
}

export async function createIncomingGatePass(
  organizationId: string,
  input: CreateIncomingGatePassInput,
): Promise<IncomingGatePassDetails> {
  const { data } = await api.post<IncomingGatePassDetails>(gatePassesPath, {
    ...input,
    organizationId,
  })
  return data
}

export async function updateIncomingGatePass(
  organizationId: string,
  gatePassId: string,
  input: UpdateIncomingGatePassInput,
): Promise<IncomingGatePassDetails> {
  const { data } = await api.patch<IncomingGatePassDetails>(
    `${gatePassesPath}/${encodeURIComponent(gatePassId)}`,
    { ...input, organizationId },
  )
  return data
}

export async function voidIncomingGatePass(
  organizationId: string,
  gatePassId: string,
  input: VoidIncomingGatePassInput = {},
): Promise<IncomingGatePassDetails> {
  const reason = input.reason?.trim()
  const { data } = await api.post<IncomingGatePassDetails>(
    `${gatePassesPath}/${encodeURIComponent(gatePassId)}/void`,
    { organizationId, ...(reason ? { reason } : {}) },
  )
  return data
}

export async function listIncomingGatePassEditLogs(
  organizationId: string,
  request: ListIncomingGatePassEditLogsRequest = {},
): Promise<IncomingGatePassEditLogPage> {
  const { gatePassId, limit, cursor } = request
  const { data } = await api.get<IncomingGatePassEditLogPage>(`${gatePassesPath}/edit-logs`, {
    params: {
      organizationId,
      gatePassId,
      limit,
      cursor,
    },
  })
  return data
}

export async function listThekedarLedgers(
  organizationId: string,
): Promise<ThekedarLedgerDetails[]> {
  const { data } = await api.get<ThekedarLedgerDetails[]>(
    `${facilityBase}/thekedar-ledgers`,
    { params: { organizationId } },
  )
  return data
}
