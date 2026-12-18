import { createElement, useCallback, useState } from 'react'
import { toast } from '@/components/ui/toast'
import type { TransferStockReportExportData } from '@/features/transfer-stock-report/utils/build-transfer-stock-report-pdf-data'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { registerPdfFonts } from '@/lib/pdf/register-pdf-fonts'
import { useSessionStore } from '@/stores/session-store'

type UseTransferStockReportExportPdfArgs = {
  /** Builds the export data lazily (only when the user exports). */
  buildReportData: () => TransferStockReportExportData
}

export function useTransferStockReportExportPdf({
  buildReportData,
}: UseTransferStockReportExportPdfArgs) {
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
      const [{ pdf, Font }, { default: TransferStockReportPdf }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('@/features/transfer-stock-report/pdf/transfer-stock-report-pdf'),
      ])
      registerPdfFonts(Font)

      const facility = facilityQuery.data
      const blob = await pdf(
        createElement(TransferStockReportPdf, {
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
          title: 'Allow pop-ups to view the transfer stock report PDF',
        })
        return
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      console.error(error)
      toast.add({ type: 'error', title: 'Could not generate transfer stock report PDF' })
    } finally {
      setIsExporting(false)
    }
  }, [buildReportData, facilityQuery.data, isExporting])

  return { exportPdf, isExporting }
}
