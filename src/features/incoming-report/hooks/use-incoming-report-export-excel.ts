import { useCallback, useState } from 'react'
import { toast } from '@/components/ui/toast'
import type { IncomingReportExportData } from '@/features/incoming-report/utils/build-incoming-report-pdf-data'
import {
  buildIncomingReportPreviewData,
  exportIncomingReportExcel,
  hasIncomingReportExportRows,
  type BuildIncomingReportExcelPackageInput,
} from '@/features/incoming-report/utils/export-incoming-report-excel'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

type UseIncomingReportExportExcelArgs = {
  /** Builds the export data lazily (only when the user exports / previews). */
  buildReportData: () => IncomingReportExportData
}

export function useIncomingReportExportExcel({
  buildReportData,
}: UseIncomingReportExportExcelArgs) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isExporting, setIsExporting] = useState(false)

  const buildExportInput =
    useCallback((): BuildIncomingReportExcelPackageInput | null => {
      const reportData = buildReportData()
      if (!hasIncomingReportExportRows(reportData)) return null

      const facility = facilityQuery.data
      return {
        reportData,
        coldStorageName: facility?.name?.trim() || 'Cold Storage',
        coldStorageAddress: facility?.address?.trim() || undefined,
      }
    }, [buildReportData, facilityQuery.data])

  const exportExcel = useCallback(async () => {
    if (isExporting) return
    const exportInput = buildExportInput()
    if (!exportInput) {
      toast.add({ type: 'error', title: 'No rows to export' })
      return
    }

    setIsExporting(true)
    try {
      await exportIncomingReportExcel(exportInput)
      toast.add({ type: 'success', title: 'Excel downloaded' })
    } catch (error) {
      console.error(error)
      toast.add({ type: 'error', title: 'Could not export Excel' })
    } finally {
      setIsExporting(false)
    }
  }, [buildExportInput, isExporting])

  const buildPreview = useCallback(() => {
    const exportInput = buildExportInput()
    if (!exportInput) return null
    return {
      exportInput,
      preview: buildIncomingReportPreviewData(exportInput),
    }
  }, [buildExportInput])

  return {
    exportExcel,
    isExporting,
    buildPreview,
    coldStorageName: facilityQuery.data?.name?.trim() || 'Cold Storage',
  }
}
