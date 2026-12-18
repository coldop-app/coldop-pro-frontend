import { useCallback, useState } from 'react'
import { toast } from '@/components/ui/toast'
import type { OutgoingReportExportData } from '@/features/outgoing-report/utils/build-outgoing-report-pdf-data'
import {
  buildOutgoingReportPreviewData,
  exportOutgoingReportExcel,
  hasOutgoingReportExportRows,
  type BuildOutgoingReportExcelPackageInput,
} from '@/features/outgoing-report/utils/export-outgoing-report-excel'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

type UseOutgoingReportExportExcelArgs = {
  /** Builds the export data lazily (only when the user exports / previews). */
  buildReportData: () => OutgoingReportExportData
}

export function useOutgoingReportExportExcel({
  buildReportData,
}: UseOutgoingReportExportExcelArgs) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isExporting, setIsExporting] = useState(false)

  const buildExportInput =
    useCallback((): BuildOutgoingReportExcelPackageInput | null => {
      const reportData = buildReportData()
      if (!hasOutgoingReportExportRows(reportData)) return null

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
      await exportOutgoingReportExcel(exportInput)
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
      preview: buildOutgoingReportPreviewData(exportInput),
    }
  }, [buildExportInput])

  return {
    exportExcel,
    isExporting,
    buildPreview,
    coldStorageName: facilityQuery.data?.name?.trim() || 'Cold Storage',
  }
}
