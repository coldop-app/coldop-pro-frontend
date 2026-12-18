import { createElement, useCallback, useState } from 'react'
import { toast } from '@/components/ui/toast'
import type { IncomingReportExportData } from '@/features/incoming-report/utils/build-incoming-report-pdf-data'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { registerPdfFonts } from '@/lib/pdf/register-pdf-fonts'
import { useSessionStore } from '@/stores/session-store'

type UseIncomingReportExportPdfArgs = {
  /** Builds the export data lazily (only when the user exports). */
  buildReportData: () => IncomingReportExportData
}

export function useIncomingReportExportPdf({
  buildReportData,
}: UseIncomingReportExportPdfArgs) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isExporting, setIsExporting] = useState(false)

  const exportPdf = useCallback(async () => {
    if (isExporting) return

    const data = buildReportData()
    if (data.rows.length === 0 || data.columns.length === 0) {
      toast.add({ type: 'error', title: 'No rows to export' })
      return
    }

    setIsExporting(true)
    try {
      const [{ pdf, Font }, { default: IncomingReportPdf }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('@/features/incoming-report/pdf/incoming-report-pdf'),
      ])
      registerPdfFonts(Font)

      const facility = facilityQuery.data
      const blob = await pdf(
        createElement(IncomingReportPdf, {
          ...data,
          coldStorageName: facility?.name?.trim() || 'Cold Storage',
          coldStorageAddress: facility?.address?.trim() || undefined,
          coldStorageLogo: facility?.logo?.trim() || undefined,
        }) as Parameters<typeof pdf>[0],
      ).toBlob()

      const url = URL.createObjectURL(blob)
      const opened = window.open(url, '_blank', 'noopener,noreferrer')
      if (!opened) {
        URL.revokeObjectURL(url)
        toast.add({
          type: 'error',
          title: 'Allow pop-ups to view the incoming report PDF',
        })
        return
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      console.error(error)
      toast.add({ type: 'error', title: 'Could not generate incoming report PDF' })
    } finally {
      setIsExporting(false)
    }
  }, [buildReportData, facilityQuery.data, isExporting])

  return { exportPdf, isExporting }
}
