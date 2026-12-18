export type ShedDaybookType =
  | 'all'
  | 'incoming'
  | 'direct-incoming'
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
    placeholder: 'Enter gate pass or grading number',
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
