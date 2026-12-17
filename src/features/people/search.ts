import { z } from 'zod'
import {
  DEFAULT_DAYBOOK_LIST_QUERY,
  type DaybookSearchBy,
  type DaybookSort,
  type DaybookType,
} from '@/features/daybook/types'

const daybookTypeSchema = z.enum(['all', 'incoming', 'outgoing'])
const daybookSortSchema = z.enum(['latest', 'oldest'])
const daybookSearchBySchema = z.enum([
  'gatePassNumber',
  'manualParchiNumber',
  'marka',
  'remarks',
])

const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)

const optionalQuery = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined))
  .catch(undefined)

export const farmerProfileSearchSchema = z.object({
  type: daybookTypeSchema
    .default(DEFAULT_DAYBOOK_LIST_QUERY.type)
    .catch(DEFAULT_DAYBOOK_LIST_QUERY.type),
  sort: daybookSortSchema
    .default(DEFAULT_DAYBOOK_LIST_QUERY.sort)
    .catch(DEFAULT_DAYBOOK_LIST_QUERY.sort),
  searchBy: daybookSearchBySchema
    .default(DEFAULT_DAYBOOK_LIST_QUERY.searchBy)
    .catch(DEFAULT_DAYBOOK_LIST_QUERY.searchBy),
  q: optionalQuery,
  fromDate: optionalDate,
  toDate: optionalDate,
})

export type FarmerProfileSearch = {
  type: DaybookType
  sort: DaybookSort
  searchBy: DaybookSearchBy
  q?: string
  fromDate?: string
  toDate?: string
}
