import type {
  StockTransferReport,
  StockTransferReportParams,
} from '@/features/transfer-stock-report/types'
import { api } from '@/lib/api/client'

const reportPath = '/api/v1/owner/facility/stock-transfers/report'

export async function getStockTransferReport(
  organizationId: string,
  params: StockTransferReportParams = {},
): Promise<StockTransferReport> {
  const { fromDate, toDate } = params
  const { data } = await api.get<StockTransferReport>(reportPath, {
    params: {
      organizationId,
      fromDate,
      toDate,
    },
  })
  return data
}
