import type {
  CreateDirectEntryToShedInput,
  CreateShedDispatchInput,
  CreateShedGradingInput,
  CreateStorageToShedInput,
  DirectEntryToShedDetails,
  DirectEntryToShedEditLogPage,
  ListDirectEntryToShedEditLogsParams,
  ListEligibleShedDispatchLotsParams,
  ListStorageToShedEditLogsParams,
  NextDirectEntryToShedNumber,
  NextShedDispatchNumber,
  NextShedGradingNumber,
  NextStorageToShedNumber,
  ProposeShedDispatchAllocationsInput,
  ProposeShedDispatchAllocationsResult,
  ShedDispatchDetails,
  ShedDispatchEligibleLot,
  ShedGradingDetails,
  StorageToShedDetails,
  StorageToShedEditLogPage,
  UpdateDirectEntryToShedInput,
  UpdateStorageToShedInput,
  VoidDirectEntryToShedInput,
  VoidShedDispatchInput,
  VoidShedGradingInput,
  VoidStorageToShedInput,
} from '@/features/shed/types'
import { api } from '@/lib/api/client'

const facilityBase = '/api/v1/owner/facility'
const storageToShedPath = `${facilityBase}/storage-to-shed`
const directEntryToShedPath = `${facilityBase}/direct-entry-to-shed`
const shedGradingPath = `${facilityBase}/shed-grading`
const shedDispatchPath = `${facilityBase}/shed-dispatch`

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

export type ListDirectEntryToShedEditLogsRequest = ListDirectEntryToShedEditLogsParams & {
  cursor?: string
}

export async function getNextDirectEntryToShedNumber(
  organizationId: string,
): Promise<NextDirectEntryToShedNumber> {
  const { data } = await api.get<NextDirectEntryToShedNumber>(
    `${directEntryToShedPath}/next-number`,
    { params: { organizationId } },
  )
  return data
}

export async function getDirectEntryToShed(
  organizationId: string,
  directEntryToShedId: string,
): Promise<DirectEntryToShedDetails> {
  const { data } = await api.get<DirectEntryToShedDetails>(
    `${directEntryToShedPath}/${encodeURIComponent(directEntryToShedId)}`,
    { params: { organizationId } },
  )
  return data
}

export async function createDirectEntryToShed(
  organizationId: string,
  input: CreateDirectEntryToShedInput,
): Promise<DirectEntryToShedDetails> {
  const { data } = await api.post<DirectEntryToShedDetails>(directEntryToShedPath, {
    ...input,
    organizationId,
  })
  return data
}

export async function updateDirectEntryToShed(
  organizationId: string,
  directEntryToShedId: string,
  input: UpdateDirectEntryToShedInput,
): Promise<DirectEntryToShedDetails> {
  const { data } = await api.patch<DirectEntryToShedDetails>(
    `${directEntryToShedPath}/${encodeURIComponent(directEntryToShedId)}`,
    { ...input, organizationId },
  )
  return data
}

export async function voidDirectEntryToShed(
  organizationId: string,
  directEntryToShedId: string,
  input: VoidDirectEntryToShedInput = {},
): Promise<DirectEntryToShedDetails> {
  const reason = input.reason?.trim()
  const { data } = await api.post<DirectEntryToShedDetails>(
    `${directEntryToShedPath}/${encodeURIComponent(directEntryToShedId)}/void`,
    { organizationId, ...(reason ? { reason } : {}) },
  )
  return data
}

export async function listDirectEntryToShedEditLogs(
  organizationId: string,
  request: ListDirectEntryToShedEditLogsRequest = {},
): Promise<DirectEntryToShedEditLogPage> {
  const { directEntryToShedId, limit, cursor } = request
  const { data } = await api.get<DirectEntryToShedEditLogPage>(
    `${directEntryToShedPath}/edit-logs`,
    {
      params: {
        organizationId,
        directEntryToShedId,
        limit,
        cursor,
      },
    },
  )
  return data
}

export async function getNextShedGradingNumber(
  organizationId: string,
): Promise<NextShedGradingNumber> {
  const { data } = await api.get<NextShedGradingNumber>(`${shedGradingPath}/next-number`, {
    params: { organizationId },
  })
  return data
}

export async function getShedGrading(
  organizationId: string,
  shedGradingId: string,
): Promise<ShedGradingDetails> {
  const { data } = await api.get<ShedGradingDetails>(
    `${shedGradingPath}/${encodeURIComponent(shedGradingId)}`,
    { params: { organizationId } },
  )
  return data
}

export async function createShedGrading(
  organizationId: string,
  input: CreateShedGradingInput,
): Promise<ShedGradingDetails> {
  const { data } = await api.post<ShedGradingDetails>(shedGradingPath, {
    ...input,
    organizationId,
  })
  return data
}

export async function voidShedGrading(
  organizationId: string,
  shedGradingId: string,
  input: VoidShedGradingInput = {},
): Promise<ShedGradingDetails> {
  const reason = input.reason?.trim()
  const { data } = await api.post<ShedGradingDetails>(
    `${shedGradingPath}/${encodeURIComponent(shedGradingId)}/void`,
    { organizationId, ...(reason ? { reason } : {}) },
  )
  return data
}

export async function getNextShedDispatchNumber(
  organizationId: string,
): Promise<NextShedDispatchNumber> {
  const { data } = await api.get<NextShedDispatchNumber>(`${shedDispatchPath}/next-number`, {
    params: { organizationId },
  })
  return data
}

export async function listEligibleShedDispatchLots(
  organizationId: string,
  params: ListEligibleShedDispatchLotsParams,
): Promise<ShedDispatchEligibleLot[]> {
  const { data } = await api.get<ShedDispatchEligibleLot[]>(
    `${shedDispatchPath}/eligible-lots`,
    { params: { organizationId, ...params } },
  )
  return data
}

export async function proposeShedDispatchAllocations(
  organizationId: string,
  input: ProposeShedDispatchAllocationsInput,
): Promise<ProposeShedDispatchAllocationsResult> {
  const { data } = await api.post<ProposeShedDispatchAllocationsResult>(
    `${shedDispatchPath}/propose-allocations`,
    { organizationId, ...input },
  )
  return data
}

export async function getShedDispatch(
  organizationId: string,
  shedDispatchId: string,
): Promise<ShedDispatchDetails> {
  const { data } = await api.get<ShedDispatchDetails>(
    `${shedDispatchPath}/${encodeURIComponent(shedDispatchId)}`,
    { params: { organizationId } },
  )
  return data
}

export async function createShedDispatch(
  organizationId: string,
  input: CreateShedDispatchInput,
): Promise<ShedDispatchDetails> {
  const { data } = await api.post<ShedDispatchDetails>(shedDispatchPath, {
    ...input,
    organizationId,
  })
  return data
}

export async function voidShedDispatch(
  organizationId: string,
  shedDispatchId: string,
  input: VoidShedDispatchInput = {},
): Promise<ShedDispatchDetails> {
  const reason = input.reason?.trim()
  const { data } = await api.post<ShedDispatchDetails>(
    `${shedDispatchPath}/${encodeURIComponent(shedDispatchId)}/void`,
    { organizationId, ...(reason ? { reason } : {}) },
  )
  return data
}
