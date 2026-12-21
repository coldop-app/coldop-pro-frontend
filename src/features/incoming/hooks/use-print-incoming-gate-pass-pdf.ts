import { useCallback, useState, type ReactElement } from 'react'
import { createElement } from 'react'
import type { DocumentProps } from '@react-pdf/renderer'

import { toast } from '@/components/ui/toast'
import type { IncomingGatePassSummary } from '@/features/incoming/types'
import { buildIncomingGatePassPdfData } from '@/features/incoming/utils/build-incoming-gate-pass-pdf-data'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { registerPdfFonts } from '@/lib/pdf/register-pdf-fonts'
import { useSessionStore } from '@/stores/session-store'

export function usePrintIncomingGatePassPdf() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isPrinting, setIsPrinting] = useState(false)

  const printGatePass = useCallback(
    async (gatePass: IncomingGatePassSummary) => {
      if (isPrinting) return

      setIsPrinting(true)
      try {
        const [{ pdf, Font }, { default: IncomingGatePassReceiptPdf }] = await Promise.all([
          import('@react-pdf/renderer'),
          import('@/features/incoming/pdf/incoming-gate-pass-receipt-pdf'),
        ])
        registerPdfFonts(Font)

        const data = buildIncomingGatePassPdfData(gatePass)
        const facility = facilityQuery.data
        const coldStorageName = facility?.name?.trim() || 'Cold Storage'
        const coldStorageAddress = facility?.address?.trim() || undefined
        const coldStorageLogo = facility?.logo?.trim() || undefined

        const blob = await pdf(
          createElement(IncomingGatePassReceiptPdf, {
            ...data,
            coldStorageName,
            coldStorageAddress,
            coldStorageLogo,
          }) as ReactElement<DocumentProps>,
        ).toBlob()

        const url = URL.createObjectURL(blob)
        const opened = window.open(url, '_blank', 'noopener,noreferrer')
        if (!opened) {
          URL.revokeObjectURL(url)
          toast.add({
            type: 'error',
            title: 'Allow pop-ups to view the gate pass PDF',
          })
          return
        }

        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      } catch (error) {
        console.error(error)
        toast.add({
          type: 'error',
          title: 'Could not generate gate pass PDF',
        })
      } finally {
        setIsPrinting(false)
      }
    },
    [facilityQuery.data, isPrinting],
  )

  return { printGatePass, isPrinting, isFacilityLoading: facilityQuery.isPending }
}
