import type {
  CreateStorageToShedInput,
  ListStorageToShedEditLogsParams,
  NextStorageToShedNumber,
  StorageToShedDetails,
  StorageToShedEditLogPage,
  UpdateStorageToShedInput,
  VoidStorageToShedInput,
} from '@/features/shed/types'
import { api } from '@/lib/api/client'

const facilityBase = '/api/v1/owner/facility'
const storageToShedPath = `${facilityBase}/storage-to-shed`

export type ListStorageToShedEditLogsRequest = ListStorageToShedEditLogsParams & {
  cursor?: string
}

export async function getNextStorageToShedNumber(
  organizationId: string,
): Promise<NextStorageToShedNumber> {
  const { data } = await api.get<NextStorageToShedNumber>(
    `${storageToShedPath}/next-number`,
    { params: { organizationId } },
  )
  return data
}

export async function getStorageToShed(
  organizationId: string,
  storageToShedId: string,
): Promise<StorageToShedDetails> {
  const { data } = await api.get<StorageToShedDetails>(
    `${storageToShedPath}/${encodeURIComponent(storageToShedId)}`,
    { params: { organizationId } },
  )
  return data
}

export async function createStorageToShed(
  organizationId: string,
  input: CreateStorageToShedInput,
): Promise<StorageToShedDetails> {
  const { data } = await api.post<StorageToShedDetails>(storageToShedPath, {
    ...input,
    organizationId,
  })
  return data
}

export async function updateStorageToShed(
  organizationId: string,
  storageToShedId: string,
  input: UpdateStorageToShedInput,
): Promise<StorageToShedDetails> {
  const { data } = await api.patch<StorageToShedDetails>(
    `${storageToShedPath}/${encodeURIComponent(storageToShedId)}`,
    { ...input, organizationId },
  )
  return data
}

export async function voidStorageToShed(
  organizationId: string,
  storageToShedId: string,
  input: VoidStorageToShedInput = {},
): Promise<StorageToShedDetails> {
  const reason = input.reason?.trim()
  const { data } = await api.post<StorageToShedDetails>(
    `${storageToShedPath}/${encodeURIComponent(storageToShedId)}/void`,
    { organizationId, ...(reason ? { reason } : {}) },
  )
  return data
}

export async function listStorageToShedEditLogs(
  organizationId: string,
  request: ListStorageToShedEditLogsRequest = {},
): Promise<StorageToShedEditLogPage> {
  const { storageToShedId, limit, cursor } = request
  const { data } = await api.get<StorageToShedEditLogPage>(`${storageToShedPath}/edit-logs`, {
    params: {
      organizationId,
      storageToShedId,
      limit,
      cursor,
    },
  })
  return data
}
