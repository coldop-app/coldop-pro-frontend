import type { IncomingGatePassSummary } from '@/features/incoming/types'
import type { OutgoingGatePassSummary } from '@/features/outgoing/types'

export type DaybookType = 'all' | 'incoming' | 'outgoing'
export type DaybookSort = 'latest' | 'oldest'
export type DaybookSearchBy =
  | 'gatePassNumber'
  | 'manualParchiNumber'
  | 'marka'
  | 'remarks'

export type DaybookIncomingItem = IncomingGatePassSummary & { kind: 'incoming' }
export type DaybookOutgoingItem = OutgoingGatePassSummary & { kind: 'outgoing' }
export type DaybookItem = DaybookIncomingItem | DaybookOutgoingItem

export type DaybookPage = {
  items: DaybookItem[]
  nextCursor: string | null
}

export type ListDaybookParams = {
  type?: DaybookType
  sort?: DaybookSort
  searchBy?: DaybookSearchBy
  q?: string
  farmerAccountId?: string
  status?: 'posted' | 'voided'
  fromDate?: string
  toDate?: string
  limit?: number
}

export type DaybookListQuery = {
  type: DaybookType
  sort: DaybookSort
  searchBy: DaybookSearchBy
  q: string
}

export const DEFAULT_DAYBOOK_LIST_QUERY: DaybookListQuery = {
  type: 'all',
  sort: 'latest',
  searchBy: 'gatePassNumber',
  q: '',
}
