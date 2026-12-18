import { createElement, useCallback, useState } from 'react'
import { toast } from '@/components/ui/toast'
import type { DaybookItem } from '@/features/daybook/types'
import type {
  FarmerDetail,
  FarmerGatePassCatalog,
  FarmerStats,
} from '@/features/people/types'
import type { StockLedgerSearch } from '@/features/people/stock-ledger/search'
import type { StockLedgerSections } from '@/features/people/stock-ledger/utils/build-stock-ledger-rows'
import { buildStockLedgerPdfData } from '@/features/people/stock-ledger/utils/build-stock-ledger-pdf-data'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { registerPdfFonts } from '@/lib/pdf/register-pdf-fonts'
import { useSessionStore } from '@/stores/session-store'

type UseStockLedgerExportPdfArgs = {
  farmer: FarmerDetail
  catalog: FarmerGatePassCatalog | undefined
  sections: StockLedgerSections
  sizeColumns: string[]
  stats: FarmerStats
  search: StockLedgerSearch
  showStockFilter: boolean
  showMarka: boolean
  showLocation?: boolean
  filteredEntries: DaybookItem[]
}

export function useStockLedgerExportPdf(args: UseStockLedgerExportPdfArgs) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isExporting, setIsExporting] = useState(false)

  const exportPdf = useCallback(async () => {
    if (isExporting) return
    setIsExporting(true)
    try {
      const [{ pdf, Font }, { default: StockLedgerReportPdf }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('@/features/people/stock-ledger/pdf/stock-ledger-report-pdf'),
      ])
      registerPdfFonts(Font)

      const data = buildStockLedgerPdfData(args)
      const facility = facilityQuery.data
      const blob = await pdf(
        createElement(StockLedgerReportPdf, {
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
          title: 'Allow pop-ups to view the stock ledger PDF',
        })
        return
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      console.error(error)
      toast.add({
        type: 'error',
        title: 'Could not generate stock ledger PDF',
      })
    } finally {
      setIsExporting(false)
    }
  }, [args, facilityQuery.data, isExporting])

  return { exportPdf, isExporting }
}
