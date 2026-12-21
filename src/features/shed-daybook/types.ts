import type {
  DirectEntryToShedSummary,
  ShedDispatchSummary,
  ShedGradingSummary,
  StorageToShedSummary,
} from '@/features/shed/types'

export type ShedDaybookType =
  | 'all'
  | 'incoming'
  | 'direct-incoming'
  | 'receiving'
  | 'grading'
  | 'dispatch'

export type ShedDaybookSort = 'latest' | 'oldest'

export type ShedDaybookSearchBy =
  | 'documentNumber'
  | 'manualParchiNumber'
  | 'remarks'

export type ShedDaybookListQuery = {
  type: ShedDaybookType
  sort: ShedDaybookSort
  searchBy: ShedDaybookSearchBy
  q: string
}

export type ListShedDaybookParams = {
  type?: ShedDaybookType
  sort?: ShedDaybookSort
  searchBy?: ShedDaybookSearchBy
  q?: string
  farmerAccountId?: string
  status?: 'posted' | 'voided'
  fromDate?: string
  toDate?: string
  limit?: number
}

export type ShedDaybookStorageToShedItem = StorageToShedSummary & {
  kind: 'storage-to-shed'
}

export type ShedDaybookDirectEntryToShedItem = DirectEntryToShedSummary & {
  kind: 'direct-entry-to-shed'
}

export type ShedDaybookReceivingGatePassItem = DirectEntryToShedSummary & {
  kind: 'receiving-gate-pass'
}

export type ShedDaybookShedGradingItem = ShedGradingSummary & {
  kind: 'shed-grading'
}

export type ShedDaybookShedDispatchItem = ShedDispatchSummary & {
  kind: 'shed-dispatch'
}

export type ShedDaybookItem =
  | ShedDaybookStorageToShedItem
  | ShedDaybookDirectEntryToShedItem
  | ShedDaybookReceivingGatePassItem
  | ShedDaybookShedGradingItem
  | ShedDaybookShedDispatchItem

export type ShedDaybookPage = {
  items: ShedDaybookItem[]
  nextCursor: string | null
}

export type ShedGatePassCardLot = {
  id: string
  sizeLabel: string
  /** Bags moved onto the shed when the pass was created. */
  initialQuantity: number
  /** Bags still on the shed for this lot. */
  currentQuantity: number
  /** Chamber source remaining after STS; null for direct entry. */
  sourceBalanceAfter: number | null
  lotNumber: string | null
}

export type ShedGatePassCardKind =
  | 'storage-to-shed'
  | 'direct-entry-to-shed'
  | 'receiving-gate-pass'
  | 'shed-grading'
  | 'shed-dispatch'

export type ShedGradingCardInputLine = {
  id: string
  sourcePassNumber: number
  sourceKind: 'storage_to_shed' | 'direct_entry_to_shed' | 'receiving_gate_pass'
  sizeLabel: string
  quantityTaken: number
  weightTaken: number | null
}

export type ShedGradingCardOutputLine = {
  id: string
  sizeLabel: string
  quantity: number
  weight: number | null
}

export type ShedGatePassCardView = {
  id: string
  kind: ShedGatePassCardKind
  gatePassNumber: number
  displayDate: string
  entryDate: string
  manualParchiNumber: string | null
  status: 'posted' | 'voided'
  farmerName: string
  accountNumber: string
  farmerPhone: string | null
  farmerAddress: string
  commodityLabel: string
  varietyLabel: string
  shedOptionLabel: string
  stockFilterLabel: string | null
  totalBags: number
  lots: ShedGatePassCardLot[]
  remarks: string | null
  createdByName: string
  voidedAt: string | null
  voidedReason: string | null
  commodityId?: string
  isGradedRestock?: boolean
  /** Grading-only summary counts when kind is shed-grading. */
  gradingTotals?: {
    inputQuantity: number
    outputQuantity: number
    wastageQuantity: number
    inputWeight: number | null
    outputWeight: number | null
    wastageWeight: number | null
  }
  /** Source lots consumed by grading. Present when kind is shed-grading. */
  gradingInputs?: ShedGradingCardInputLine[]
  /** Graded output lots restocked after grading. Present when kind is shed-grading. */
  gradingOutputs?: ShedGradingCardOutputLine[]
  /** Dispatch-only truck / route summary. */
  dispatchMeta?: {
    truckNumber: string
    fromLocation: string
    toLocation: string
    dispatchKind: 'farmer' | 'owner'
  }
}

export const DEFAULT_SHED_DAYBOOK_LIST_QUERY: ShedDaybookListQuery = {
  type: 'all',
  sort: 'latest',
  searchBy: 'documentNumber',
  q: '',
}

export const shedDaybookTypeOptions = [
  { value: 'all', label: 'All' },
  { value: 'incoming', label: 'Incoming' },
  { value: 'direct-incoming', label: 'Direct Incoming' },
  { value: 'receiving', label: 'Receiving' },
  { value: 'grading', label: 'Grading' },
  { value: 'dispatch', label: 'Dispatch' },
] as const

export const shedDaybookSortOptions = [
  { value: 'latest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
] as const

export const shedDaybookSearchByOptions = [
  {
    value: 'documentNumber',
    label: 'Doc No',
    placeholder: 'Enter gate pass, grading, or dispatch number',
  },
  {
    value: 'manualParchiNumber',
    label: 'Manual Parchi',
    placeholder: 'Enter manual parchi number',
  },
  { value: 'remarks', label: 'Remarks', placeholder: 'Search in remarks' },
] as const

export function isShedDaybookType(
  value: string | null,
): value is ShedDaybookType {
  return shedDaybookTypeOptions.some((option) => option.value === value)
}

export function isShedDaybookSort(
  value: string | null,
): value is ShedDaybookSort {
  return shedDaybookSortOptions.some((option) => option.value === value)
}

export function isShedDaybookSearchBy(
  value: string | null,
): value is ShedDaybookSearchBy {
  return shedDaybookSearchByOptions.some((option) => option.value === value)
}
