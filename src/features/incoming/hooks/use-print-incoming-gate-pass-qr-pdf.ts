import { createElement, useCallback, useState, type ReactElement } from 'react'
import type { DocumentProps } from '@react-pdf/renderer'

import { toast } from '@/components/ui/toast'
import type { IncomingGatePassSummary } from '@/features/incoming/types'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { buildQrVectorData } from '@/lib/pdf/build-qr-vector-data'
import { registerPdfFonts } from '@/lib/pdf/register-pdf-fonts'
import { useSessionStore } from '@/stores/session-store'

const EMPTY_MARKA = '—'

function buildLotNoLabel(gatePass: IncomingGatePassSummary): string {
  const lotNumbers = [
    ...new Set(
      gatePass.lots
        .map((lot) => lot.lotNumber?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ]
  return lotNumbers.length > 0 ? lotNumbers.join(', ') : EMPTY_MARKA
}

export function usePrintIncomingGatePassQrPdf() {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const facilityQuery = useFacilityProfile(organizationId)
  const [isPrintingQr, setIsPrintingQr] = useState(false)

  const printGatePassQr = useCallback(
    async (gatePass: IncomingGatePassSummary) => {
      if (isPrintingQr) return

      setIsPrintingQr(true)
      try {
        const [{ pdf, Font }, { default: IncomingGatePassQrPdf }] = await Promise.all([
          import('@react-pdf/renderer'),
          import('@/features/incoming/pdf/incoming-gate-pass-qr-pdf'),
        ])
        registerPdfFonts(Font)

        const coldStorageName = facilityQuery.data?.name?.trim() || 'Cold Storage'
        const qr = buildQrVectorData(gatePass.id)

        const blob = await pdf(
          createElement(IncomingGatePassQrPdf, {
            coldStorageName,
            gatePassNo: gatePass.gatePassNumber,
            farmerName: gatePass.farmerName,
            lotNo: buildLotNoLabel(gatePass),
            qr,
          }) as ReactElement<DocumentProps>,
        ).toBlob()

        const url = URL.createObjectURL(blob)
        const opened = window.open(url, '_blank', 'noopener,noreferrer')
        if (!opened) {
          URL.revokeObjectURL(url)
          toast.add({
            type: 'error',
            title: 'Allow pop-ups to view the QR sticker PDF',
          })
          return
        }

        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      } catch (error) {
        console.error(error)
        toast.add({
          type: 'error',
          title: 'Could not generate QR sticker PDF',
        })
      } finally {
        setIsPrintingQr(false)
      }
    },
    [facilityQuery.data, isPrintingQr],
  )

  return { printGatePassQr, isPrintingQr }
}
