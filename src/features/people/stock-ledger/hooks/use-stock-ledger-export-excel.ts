import { useCallback, useState } from 'react'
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
import {
  buildStockLedgerPreviewData,
  exportStockLedgerExcel,
  type BuildStockLedgerExcelPackageInput,
} from '@/features/people/stock-ledger/utils/export-stock-ledger-excel'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

type UseStockLedgerExportExcelArgs = {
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

export function useStockLedgerExportExcel(args: UseStockLedgerExportExcelArgs) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isExporting, setIsExporting] = useState(false)

  const buildExportInput =
    useCallback((): BuildStockLedgerExcelPackageInput | null => {
      const reportData = buildStockLedgerPdfData(args)
      if (
        reportData.incomingLedger.length === 0 &&
        reportData.outgoingLedger.length === 0
      ) {
        return null
      }

      const facility = facilityQuery.data
      return {
        reportData,
        coldStorageName: facility?.name?.trim() || 'Cold Storage',
        coldStorageAddress: facility?.address?.trim() || undefined,
        filterSummaryLines:
          reportData.filterSummary.length > 0
            ? reportData.filterSummary
            : ['Filters: none applied'],
      }
    }, [args, facilityQuery.data])

  const exportExcel = useCallback(async () => {
    if (isExporting) return
    const exportInput = buildExportInput()
    if (!exportInput) {
      toast.add({
        type: 'error',
        title: 'No rows to export',
      })
      return
    }

    setIsExporting(true)
    try {
      await exportStockLedgerExcel(exportInput)
      toast.add({
        type: 'success',
        title: 'Excel downloaded',
      })
    } catch (error) {
      console.error(error)
      toast.add({
        type: 'error',
        title: 'Could not export Excel',
      })
    } finally {
      setIsExporting(false)
    }
  }, [buildExportInput, isExporting])

  const buildPreview = useCallback(() => {
    const exportInput = buildExportInput()
    if (!exportInput) return null
    return {
      exportInput,
      preview: buildStockLedgerPreviewData(exportInput),
    }
  }, [buildExportInput])

  return {
    exportExcel,
    isExporting,
    buildExportInput,
    buildPreview,
    coldStorageName: facilityQuery.data?.name?.trim() || 'Cold Storage',
  }
}
