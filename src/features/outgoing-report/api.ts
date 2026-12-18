import type {
  OutgoingGatePassReport,
  OutgoingGatePassReportParams,
} from '@/features/outgoing-report/types'
import { api } from '@/lib/api/client'

const reportPath = '/api/v1/owner/facility/outgoing-gate-passes/report'

export async function getOutgoingGatePassReport(
  organizationId: string,
  params: OutgoingGatePassReportParams = {},
): Promise<OutgoingGatePassReport> {
  const { fromDate, toDate, status } = params
  const { data } = await api.get<OutgoingGatePassReport>(reportPath, {
    params: {
      organizationId,
      fromDate,
      toDate,
      status,
    },
  })
  return data
}
