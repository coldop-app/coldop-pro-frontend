import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { getStockTransferReport } from '@/features/transfer-stock-report/api'
import type { StockTransferReportParams } from '@/features/transfer-stock-report/types'
import { stockTransfersOrgQueryKey } from '@/features/transfer-stock/hooks/use-stock-transfers'

/** Nested under the stock-transfers org key so creating a transfer invalidates the report. */
export function stockTransferReportQueryKey(
  organizationId: string,
  params: StockTransferReportParams,
) {
  return [
    ...stockTransfersOrgQueryKey(organizationId),
    'report',
    params,
  ] as const
}

export function stockTransferReportQueryOptions(
  organizationId: string,
  params: StockTransferReportParams,
) {
  return queryOptions({
    queryKey: stockTransferReportQueryKey(organizationId, params),
    queryFn: () => getStockTransferReport(organizationId, params),
    staleTime: 30_000,
  })
}

/** Whole report for a date range (no pagination; the API caps the row count). */
export function useStockTransferReport(
  organizationId: string | null,
  params: StockTransferReportParams,
) {
  return useQuery({
    ...stockTransferReportQueryOptions(organizationId ?? '', params),
    enabled: Boolean(organizationId),
    placeholderData: keepPreviousData,
  })
}
