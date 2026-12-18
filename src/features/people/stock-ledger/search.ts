import { z } from 'zod'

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

export const stockLedgerSearchSchema = z.object({
  q: optionalQuery,
  fromDate: optionalDate,
  toDate: optionalDate,
})

export type StockLedgerSearch = {
  q?: string
  fromDate?: string
  toDate?: string
}
