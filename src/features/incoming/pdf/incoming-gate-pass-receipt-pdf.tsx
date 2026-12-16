import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer'

import type { IncomingGatePassReceiptPdfData } from '@/features/incoming/utils/build-incoming-gate-pass-pdf-data'
import { COLDOP_BRANDING, PDF_COLOR } from '@/lib/pdf/export-report-theme'

export type IncomingGatePassReceiptPdfProps = IncomingGatePassReceiptPdfData & {
  coldStorageName: string
  coldStorageAddress?: string
  coldStorageLogo?: string
}

const COLOR = PDF_COLOR

const styles = StyleSheet.create({
  page: {
    paddingTop: 40,
    paddingBottom: 52,
    paddingHorizontal: 40,
    fontFamily: 'Inter',
    fontWeight: 400,
    backgroundColor: COLOR.paper,
    color: COLOR.ink,
  },
  letterhead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 18,
  },
  headerLeft: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRight: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  logoMark: {
    width: 44,
    height: 44,
    objectFit: 'contain',
  },
  logoFallback: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: COLOR.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFallbackText: {
    color: COLOR.paper,
    fontSize: 18,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  storageName: {
    fontSize: 22,
    fontFamily: 'Outfit',
    fontWeight: 700,
    color: COLOR.ink,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  storageMeta: {
    fontSize: 8.5,
    color: COLOR.inkSoft,
    marginTop: 4,
    letterSpacing: 0.6,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  reportTitleHeader: {
    fontSize: 10,
    color: COLOR.accent,
    textTransform: 'uppercase',
    letterSpacing: 1.6,
    marginTop: 10,
    fontFamily: 'Inter',
    fontWeight: 700,
    textAlign: 'center',
  },
  voidedMark: {
    marginTop: 6,
    fontSize: 8,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.inkMuted,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  docRefBlock: {
    alignItems: 'flex-end',
  },
  docRefLabel: {
    fontSize: 7,
    color: COLOR.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  docRefValue: {
    fontSize: 12,
    color: COLOR.accent,
    fontFamily: 'Inter',
    fontWeight: 700,
    letterSpacing: 0.2,
    marginTop: 3,
  },
  docRefSub: {
    fontSize: 8,
    color: COLOR.inkSoft,
    marginTop: 4,
  },
  headerDivider: {
    borderBottomWidth: 1.25,
    borderBottomColor: COLOR.hairlineStrong,
    marginBottom: 22,
  },
  body: {
    gap: 0,
  },
  panel: {
    borderWidth: 1,
    borderColor: COLOR.hairline,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 26,
  },
  voucherRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.75,
    borderBottomColor: COLOR.hairline,
  },
  vLabel: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRightWidth: 0.75,
    borderRightColor: COLOR.hairline,
    justifyContent: 'center',
  },
  vLabelText: {
    fontSize: 7.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.55,
  },
  vValue: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRightWidth: 0.75,
    borderRightColor: COLOR.hairline,
    justifyContent: 'center',
    backgroundColor: COLOR.paper,
  },
  vValueText: {
    fontSize: 9.5,
    fontFamily: 'Inter',
    fontWeight: 400,
    color: COLOR.ink,
  },
  w15: { width: '15%' },
  w35: { width: '35%' },
  w85: { width: '85%' },
  noBorderRight: { borderRightWidth: 0 },
  noBorderBottom: { borderBottomWidth: 0 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTick: {
    width: 3,
    height: 11,
    backgroundColor: COLOR.accent,
    marginRight: 8,
    borderRadius: 1,
  },
  sectionTitle: {
    fontSize: 9.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginRight: 12,
  },
  sectionRule: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.hairline,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLOR.ink,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.hairline,
    alignItems: 'center',
  },
  tableTotalRow: {
    flexDirection: 'row',
    backgroundColor: COLOR.accentWash,
    borderLeftWidth: 2.5,
    borderLeftColor: COLOR.accent,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  colBag: { flex: 1.4 },
  colLot: { flex: 1.1 },
  colLoc: { flex: 2.2 },
  colQty: { flex: 1, textAlign: 'right' },
  colTextHeader: {
    fontSize: 7.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.45,
  },
  colTextData: {
    fontSize: 9,
    color: COLOR.ink,
  },
  colTextMuted: {
    fontSize: 9,
    color: COLOR.inkSoft,
  },
  colTextTotal: {
    fontSize: 9,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
  },
  colTextTotalAccent: {
    fontSize: 9,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  remarksText: {
    fontSize: 9,
    color: COLOR.inkSoft,
    lineHeight: 1.55,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  footer: {
    position: 'absolute',
    bottom: 22,
    left: 40,
    right: 40,
  },
  footerRule: {
    borderTopWidth: 0.5,
    borderTopColor: COLOR.hairline,
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerColLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  footerColCenter: {
    flex: 1,
    alignItems: 'center',
  },
  footerColRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  footerDisclosure: {
    fontSize: 7,
    color: COLOR.inkMuted,
  },
  footerBrandText: {
    fontSize: 7,
    color: COLOR.inkMuted,
    letterSpacing: 0.35,
  },
  footerBrandHighlight: {
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.inkSoft,
  },
  footerPage: {
    fontSize: 7,
    color: COLOR.inkMuted,
  },
})

function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.sectionHeaderRow}>
      <View style={styles.sectionTick} />
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionRule} />
    </View>
  )
}

function CenteredLetterhead({
  storageName,
  storageLocation,
  coldStorageLogo,
  gatePassLabel,
  manualParchi,
  isVoided,
}: {
  storageName: string
  storageLocation?: string
  coldStorageLogo?: string
  gatePassLabel: string
  manualParchi: string | null
  isVoided: boolean
}) {
  return (
    <View>
      <View style={styles.letterhead}>
        <View style={styles.headerLeft}>
          {coldStorageLogo ? (
            <Image src={coldStorageLogo} style={styles.logoMark} />
          ) : (
            <View style={styles.logoFallback}>
              <Text style={styles.logoFallbackText}>{storageName?.charAt(0) || 'C'}</Text>
            </View>
          )}
        </View>
        <View style={styles.headerCenter}>
          <Text style={styles.storageName}>{storageName}</Text>
          {storageLocation ? <Text style={styles.storageMeta}>{storageLocation}</Text> : null}
          <Text style={styles.reportTitleHeader}>Incoming Gate Pass</Text>
          {isVoided ? <Text style={styles.voidedMark}>Voided</Text> : null}
        </View>
        <View style={styles.headerRight}>
          <View style={styles.docRefBlock}>
            <Text style={styles.docRefLabel}>Gate Pass No.</Text>
            <Text style={styles.docRefValue}>{gatePassLabel}</Text>
            {manualParchi ? <Text style={styles.docRefSub}>Manual: {manualParchi}</Text> : null}
          </View>
        </View>
      </View>
      <View style={styles.headerDivider} />
    </View>
  )
}

function IncomingGatePassReceiptPage({
  coldStorageName,
  coldStorageAddress,
  coldStorageLogo,
  gatePassLabel,
  manualParchi,
  accountNo,
  farmerName,
  variety,
  date,
  totalInitialQuantity,
  createdBy,
  truckNo,
  bagRows,
  remarks,
  hasLotNumbers,
  isVoided,
}: IncomingGatePassReceiptPdfProps) {
  const hasTruckNo = Boolean(truckNo)

  return (
    <Page size="A4" style={styles.page}>
      <CenteredLetterhead
        storageName={coldStorageName}
        storageLocation={coldStorageAddress}
        coldStorageLogo={coldStorageLogo}
        gatePassLabel={gatePassLabel}
        manualParchi={manualParchi}
        isVoided={isVoided}
      />

      <View style={styles.body}>
        <SectionHeader title="Receipt Information" />

        <View style={styles.panel}>
          <View style={styles.voucherRow}>
            <View style={[styles.vLabel, styles.w15]}>
              <Text style={styles.vLabelText}>Name</Text>
            </View>
            <View style={[styles.vValue, styles.w35]}>
              <Text style={styles.vValueText}>{farmerName}</Text>
            </View>
            <View style={[styles.vLabel, styles.w15]}>
              <Text style={styles.vLabelText}>A/c No</Text>
            </View>
            <View style={[styles.vValue, styles.w35, styles.noBorderRight]}>
              <Text style={styles.vValueText}>{accountNo}</Text>
            </View>
          </View>

          <View style={styles.voucherRow}>
            <View style={[styles.vLabel, styles.w15]}>
              <Text style={styles.vLabelText}>Date</Text>
            </View>
            <View style={[styles.vValue, styles.w35]}>
              <Text style={styles.vValueText}>{date}</Text>
            </View>
            <View style={[styles.vLabel, styles.w15]}>
              <Text style={styles.vLabelText}>Created By</Text>
            </View>
            <View style={[styles.vValue, styles.w35, styles.noBorderRight]}>
              <Text style={styles.vValueText}>{createdBy}</Text>
            </View>
          </View>

          {hasTruckNo ? (
            <View style={[styles.voucherRow, styles.noBorderBottom]}>
              <View style={[styles.vLabel, styles.w15]}>
                <Text style={styles.vLabelText}>Variety</Text>
              </View>
              <View style={[styles.vValue, styles.w35]}>
                <Text style={styles.vValueText}>{variety}</Text>
              </View>
              <View style={[styles.vLabel, styles.w15]}>
                <Text style={styles.vLabelText}>Truck No</Text>
              </View>
              <View style={[styles.vValue, styles.w35, styles.noBorderRight]}>
                <Text style={styles.vValueText}>{truckNo}</Text>
              </View>
            </View>
          ) : (
            <View style={[styles.voucherRow, styles.noBorderBottom]}>
              <View style={[styles.vLabel, styles.w15]}>
                <Text style={styles.vLabelText}>Variety</Text>
              </View>
              <View style={[styles.vValue, styles.w85, styles.noBorderRight]}>
                <Text style={styles.vValueText}>{variety}</Text>
              </View>
            </View>
          )}
        </View>

        <SectionHeader title="Order Details" />

        <View style={styles.panel}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colBag, styles.colTextHeader]}>Bag Size</Text>
            {hasLotNumbers ? (
              <Text style={[styles.colLot, styles.colTextHeader]}>Lot No</Text>
            ) : null}
            <Text style={[styles.colLoc, styles.colTextHeader]}>Storage Location</Text>
            <Text style={[styles.colQty, styles.colTextHeader]}>Quantity</Text>
          </View>

          {bagRows.map((row, index) => (
            <View key={`${row.bagSize}-${index}`} style={styles.tableRow}>
              <Text style={[styles.colBag, styles.colTextData]}>{row.bagSize}</Text>
              {hasLotNumbers ? (
                <Text style={[styles.colLot, styles.colTextMuted]}>{row.lotNumber ?? '—'}</Text>
              ) : null}
              <Text style={[styles.colLoc, styles.colTextMuted]}>{row.location}</Text>
              <Text style={[styles.colQty, styles.colTextData]}>
                {row.initialQty.toLocaleString('en-IN')}
              </Text>
            </View>
          ))}

          <View style={styles.tableTotalRow}>
            <Text style={[styles.colBag, styles.colTextTotalAccent]}>Total</Text>
            {hasLotNumbers ? <Text style={[styles.colLot, styles.colTextTotal]} /> : null}
            <Text style={[styles.colLoc, styles.colTextTotal]} />
            <Text style={[styles.colQty, styles.colTextTotal]}>
              {totalInitialQuantity.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {remarks ? (
          <>
            <SectionHeader title="Remarks" />
            <View style={styles.panel}>
              <Text style={styles.remarksText}>{remarks}</Text>
            </View>
          </>
        ) : null}
      </View>

      <View style={styles.footer} fixed>
        <View style={styles.footerRule} />
        <View style={styles.footerRow}>
          <View style={styles.footerColLeft}>
            <Text style={styles.footerDisclosure}>Computer-generated receipt.</Text>
          </View>
          <View style={styles.footerColCenter}>
            <Text style={styles.footerBrandText}>
              {COLDOP_BRANDING.label}
              <Text style={styles.footerBrandHighlight}>{COLDOP_BRANDING.name}</Text>
            </Text>
          </View>
          <View style={styles.footerColRight}>
            <Text
              style={styles.footerPage}
              render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
            />
          </View>
        </View>
      </View>
    </Page>
  )
}

export default function IncomingGatePassReceiptPdf(props: IncomingGatePassReceiptPdfProps) {
  return (
    <Document
      author="Coldop"
      keywords="cold storage, incoming gate pass, receipt"
      subject="Incoming Gate Pass Receipt"
      title={`${props.coldStorageName} - ${props.gatePassLabel}`}
    >
      <IncomingGatePassReceiptPage {...props} />
    </Document>
  )
}
