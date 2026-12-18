import type {
  IncomingGatePassReport,
  IncomingGatePassReportParams,
} from '@/features/incoming-report/types'
import { api } from '@/lib/api/client'

const reportPath = '/api/v1/owner/facility/incoming-gate-passes/report'

export async function getIncomingGatePassReport(
  organizationId: string,
  params: IncomingGatePassReportParams = {},
): Promise<IncomingGatePassReport> {
  const { fromDate, toDate, status } = params
  const { data } = await api.get<IncomingGatePassReport>(reportPath, {
    params: {
      organizationId,
      fromDate,
      toDate,
      status,
    },
  })
  return data
}
