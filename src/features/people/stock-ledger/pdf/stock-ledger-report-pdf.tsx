import {
  Document,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from '@react-pdf/renderer'
import type {
  StockLedgerPdfData,
  StockLedgerPdfRow,
} from '@/features/people/stock-ledger/utils/build-stock-ledger-pdf-data'
import type { FarmerStockSummary } from '@/features/people/types'

const COLOR = {
  ink: '#09090b',
  inkSoft: '#71717a',
  inkMuted: '#a1a1aa',
  hairline: '#e4e4e7',
  hairlineStrong: '#27272a',
  paper: '#ffffff',
  wash: '#f4f4f5',
  accent: '#008235',
  accentWash: '#dcfce7',
  borderLight: '#f4f4f5',
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 48,
    paddingHorizontal: 34,
    fontFamily: 'Inter',
    fontWeight: 400,
    backgroundColor: COLOR.paper,
    color: COLOR.ink,
  },
  letterhead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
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
  logoMark: { width: 48, height: 48, objectFit: 'contain' },
  logoFallback: {
    width: 48,
    height: 48,
    borderRadius: 6,
    backgroundColor: COLOR.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFallbackText: {
    color: COLOR.paper,
    fontSize: 20,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  storageName: {
    fontSize: 28,
    fontFamily: 'Outfit',
    fontWeight: 700,
    color: COLOR.ink,
    letterSpacing: -0.75,
    textAlign: 'center',
  },
  storageMeta: {
    fontSize: 9,
    color: COLOR.inkSoft,
    marginTop: 4,
    letterSpacing: 0.5,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  reportTitleHeader: {
    fontSize: 11,
    color: COLOR.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginTop: 8,
    fontFamily: 'Inter',
    fontWeight: 700,
    textAlign: 'center',
  },
  docRefBlock: { alignItems: 'flex-end' },
  docRefLabel: {
    fontSize: 7,
    color: COLOR.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  docRefValue: {
    fontSize: 9,
    color: COLOR.ink,
    fontFamily: 'Inter',
    fontWeight: 700,
    letterSpacing: 0.3,
    marginTop: 2,
  },
  headerDivider: {
    borderBottomWidth: 2,
    borderBottomColor: COLOR.hairlineStrong,
    marginBottom: 2,
  },
  headerDividerThin: {
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.hairline,
    marginBottom: 20,
  },
  farmerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 16,
    marginBottom: 24,
    borderTopWidth: 0.5,
    borderTopColor: COLOR.hairline,
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.hairline,
  },
  farmerCol: { flexDirection: 'column', flex: 1 },
  farmerColRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flex: 1,
  },
  reportEyebrow: {
    fontSize: 7.5,
    color: COLOR.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 6,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  farmerName: {
    fontSize: 16,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  farmerAddress: { fontSize: 9, color: COLOR.inkSoft, lineHeight: 1.4 },
  farmerMobile: {
    fontSize: 9,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    marginTop: 4,
  },
  statBlock: { marginLeft: 32, minWidth: 100 },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconBoxIncoming: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: COLOR.accentWash,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  iconBoxOutgoing: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: COLOR.wash,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  statLabel: {
    fontSize: 9,
    color: COLOR.inkSoft,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  statMainVal: {
    fontSize: 11,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    marginBottom: 2,
  },
  statSubVal: { fontSize: 9, color: COLOR.inkSoft },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 9,
  },
  sectionTick: {
    width: 4,
    height: 12,
    backgroundColor: COLOR.accent,
    marginRight: 7,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginRight: 10,
  },
  sectionRule: {
    flex: 1,
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.hairline,
  },
  sumContainer: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLOR.borderLight,
    marginBottom: 24,
    overflow: 'hidden',
  },
  sumRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLOR.borderLight,
  },
  sumHeaderBg: { backgroundColor: COLOR.wash },
  sumTotalRowBg: { backgroundColor: COLOR.wash },
  sumBorderRight: {
    borderRightWidth: 1,
    borderRightColor: COLOR.borderLight,
  },
  sumCell: { paddingVertical: 6, paddingHorizontal: 8 },
  sumCellHeader: {
    fontSize: 8.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
  },
  sumCellValue: { fontSize: 9, color: COLOR.ink, textAlign: 'right' },
  sumCellAccent: {
    fontSize: 9,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.accent,
    textAlign: 'right',
  },
  table: {
    width: '100%',
    marginBottom: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLOR.hairline,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: COLOR.wash,
    borderBottomWidth: 1,
    borderBottomColor: COLOR.hairline,
    paddingTop: 8,
    paddingBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLOR.hairline,
    paddingTop: 9,
    paddingBottom: 9,
    alignItems: 'flex-start',
  },
  highlightRow: {
    backgroundColor: COLOR.accentWash,
    borderLeftWidth: 3,
    borderLeftColor: COLOR.accent,
  },
  highlightFooterRow: {
    backgroundColor: COLOR.accentWash,
    borderLeftWidth: 3,
    borderLeftColor: COLOR.accent,
    borderTopWidth: 0.75,
    borderTopColor: COLOR.hairlineStrong,
    borderBottomWidth: 0,
    paddingTop: 8,
    paddingBottom: 8,
  },
  ledgerCellBase: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingVertical: 1,
    paddingLeft: 8,
    paddingRight: 8,
  },
  tableCellHeader: {
    fontSize: 7.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tableCellData: {
    fontSize: 9,
    color: COLOR.ink,
    fontFamily: 'Inter',
    fontWeight: 400,
  },
  tableCellBold: {
    fontSize: 9,
    color: COLOR.ink,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  tableCellAccent: {
    fontSize: 9,
    color: COLOR.accent,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  footerTotalLabel: {
    fontSize: 9,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  subText: {
    fontSize: 7,
    color: COLOR.inkSoft,
    marginTop: 1.5,
    fontFamily: 'Inter',
    fontWeight: 400,
  },
  footer: { position: 'absolute', bottom: 20, left: 34, right: 34 },
  footerRule: {
    borderTopWidth: 0.5,
    borderTopColor: COLOR.hairline,
    marginBottom: 8,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerColLeft: { flex: 1, alignItems: 'flex-start' },
  footerColCenter: { flex: 1, alignItems: 'center' },
  footerColRight: { flex: 1, alignItems: 'flex-end' },
  footerDisclosure: { fontSize: 7.5, color: COLOR.inkMuted },
  footerBrandText: { fontSize: 8, color: COLOR.inkSoft },
  footerBrandHighlight: {
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.accent,
  },
  footerPage: { fontSize: 8, color: COLOR.inkSoft },
})

type Props = StockLedgerPdfData & {
  coldStorageName: string
  coldStorageAddress?: string
  coldStorageLogo?: string
  coldopLogo?: string
}

const bagFmt = new Intl.NumberFormat('en-IN')

function buildHeaders(
  sizeColumns: string[],
  showStockFilter: boolean,
  showMarka: boolean,
) {
  return [
    { key: 'date', label: 'Date', flex: 1.1 },
    { key: 'gatePass', label: 'Gate Pass', flex: 1.1 },
    { key: 'manualParchi', label: 'Manual Parchi', flex: 0.9 },
    { key: 'variety', label: 'Variety', flex: 1.2 },
    ...(showStockFilter
      ? [{ key: 'stockFilter', label: 'Filter', flex: 0.8 }]
      : []),
    ...(showMarka ? [{ key: 'marka', label: 'Marka', flex: 0.8 }] : []),
    ...sizeColumns.map((size) => ({
      key: `size:${size}`,
      label: size,
      flex: 0.85,
    })),
    { key: 'rowBags', label: 'Total Bags', flex: 0.85 },
    { key: 'runningTotal', label: 'Cumulative', flex: 0.9 },
    { key: 'remarks', label: 'Remarks', flex: 1 },
  ]
}

function cellValue(row: StockLedgerPdfRow, key: string): string {
  if (key.startsWith('size:')) {
    return row.sizes[key.slice(5)] ?? '—'
  }
  switch (key) {
    case 'date':
      return row.date
    case 'gatePass':
      return row.gatePass
    case 'manualParchi':
      return row.manualParchi
    case 'variety':
      return row.variety
    case 'stockFilter':
      return row.stockFilter
    case 'marka':
      return row.marka
    case 'rowBags':
      return row.rowBags
    case 'runningTotal':
      return row.runningTotal
    case 'remarks':
      return row.remarks
    default:
      return '—'
  }
}

function SummaryTable({
  summary,
}: {
  summary: FarmerStockSummary | null
}) {
  if (!summary || summary.varieties.length === 0 || summary.sizes.length === 0) {
    return (
      <Text style={{ fontSize: 9, color: COLOR.inkSoft }}>
        No stock summary available for this range.
      </Text>
    )
  }

  const sizeIds = summary.sizes.map((s) => s.id)
  const sizeLabels = summary.sizes.map((s) => s.label)

  return (
    <View style={styles.sumContainer}>
      <View style={[styles.sumRow, styles.sumHeaderBg]}>
        <View style={[styles.sumCell, styles.sumBorderRight, { flex: 1.4 }]}>
          <Text style={styles.sumCellHeader}>Variety</Text>
        </View>
        {sizeLabels.map((label) => (
          <View
            key={label}
            style={[styles.sumCell, styles.sumBorderRight, { flex: 1 }]}
          >
            <Text style={[styles.sumCellHeader, { textAlign: 'right' }]}>
              {label}
            </Text>
          </View>
        ))}
        <View style={[styles.sumCell, { flex: 1 }]}>
          <Text style={[styles.sumCellHeader, { textAlign: 'right' }]}>
            Total
          </Text>
        </View>
      </View>

      {summary.varieties.map((variety) => {
        const cells = sizeIds.map((sizeId) => {
          const match = summary.cells.find(
            (cell) =>
              cell.varietyId === variety.id && cell.commoditySizeId === sizeId,
          )
          return match?.current ?? 0
        })
        const total = cells.reduce((sum, value) => sum + value, 0)
        return (
          <View key={variety.id ?? variety.label} style={styles.sumRow}>
            <View style={[styles.sumCell, styles.sumBorderRight, { flex: 1.4 }]}>
              <Text style={{ fontSize: 9, fontWeight: 700 }}>{variety.label}</Text>
            </View>
            {cells.map((value, index) => (
              <View
                key={`${variety.id}-${sizeIds[index]}`}
                style={[styles.sumCell, styles.sumBorderRight, { flex: 1 }]}
              >
                <Text style={styles.sumCellValue}>
                  {value > 0 ? bagFmt.format(value) : '—'}
                </Text>
              </View>
            ))}
            <View style={[styles.sumCell, { flex: 1 }]}>
              <Text style={styles.sumCellAccent}>
                {total > 0 ? bagFmt.format(total) : '—'}
              </Text>
            </View>
          </View>
        )
      })}

      <View style={[styles.sumRow, styles.sumTotalRowBg, { borderBottomWidth: 0 }]}>
        <View style={[styles.sumCell, styles.sumBorderRight, { flex: 1.4 }]}>
          <Text style={styles.sumCellHeader}>Bag Total</Text>
        </View>
        {sizeIds.map((sizeId) => {
          const sizeTotal = summary.cells
            .filter((cell) => cell.commoditySizeId === sizeId)
            .reduce((sum, cell) => sum + cell.current, 0)
          return (
            <View
              key={sizeId}
              style={[styles.sumCell, styles.sumBorderRight, { flex: 1 }]}
            >
              <Text style={styles.sumCellAccent}>
                {sizeTotal > 0 ? bagFmt.format(sizeTotal) : '—'}
              </Text>
            </View>
          )
        })}
        <View style={[styles.sumCell, { flex: 1 }]}>
          <Text style={styles.sumCellAccent}>
            {bagFmt.format(summary.totals.current)}
          </Text>
        </View>
      </View>
    </View>
  )
}

function renderStackedCell(
  value: string,
  accent?: boolean,
  bold?: boolean,
) {
  const lines = value.split('\n').filter((line) => line.length > 0)
  if (lines.length <= 1) {
    return (
      <Text
        style={
          accent
            ? styles.tableCellAccent
            : bold
              ? styles.tableCellBold
              : styles.tableCellData
        }
      >
        {value || '—'}
      </Text>
    )
  }

  return (
    <View>
      <Text style={bold || accent ? styles.tableCellBold : styles.tableCellData}>
        {lines[0]}
      </Text>
      {lines.slice(1).map((line) => (
        <Text key={line} style={styles.subText}>
          {line}
        </Text>
      ))}
    </View>
  )
}

function LedgerTable({
  rows,
  sizeColumns,
  showStockFilter,
  showMarka,
  footerLabel,
  footerSizes,
  closingBalance,
  rowBagsTotal,
}: {
  rows: StockLedgerPdfRow[]
  sizeColumns: string[]
  showStockFilter: boolean
  showMarka: boolean
  footerLabel: string
  footerSizes: Record<string, number>
  closingBalance: number
  rowBagsTotal: number
}) {
  const headers = buildHeaders(sizeColumns, showStockFilter, showMarka)

  return (
    <View style={styles.table}>
      <View style={styles.tableHeaderRow} wrap={false}>
        {headers.map((header) => (
          <View
            key={header.key}
            style={[styles.ledgerCellBase, { flex: header.flex }]}
          >
            <Text style={styles.tableCellHeader}>{header.label}</Text>
          </View>
        ))}
      </View>

      {rows.map((row, index) => (
        <View
          key={`${row.gatePass}-${row.date}-${index}`}
          wrap={false}
          style={[
            styles.tableRow,
            row.isOpeningBalance ? styles.highlightRow : undefined,
          ]}
        >
          {headers.map((header) => {
            const value = cellValue(row, header.key)
            const isOpeningLabel =
              row.isOpeningBalance && header.key === 'date'
            const isBold =
              row.isOpeningBalance ||
              header.key === 'variety' ||
              header.key === 'rowBags' ||
              header.key === 'runningTotal'
            return (
              <View
                key={header.key}
                style={[styles.ledgerCellBase, { flex: header.flex }]}
              >
                {renderStackedCell(value, isOpeningLabel, isBold)}
              </View>
            )
          })}
        </View>
      ))}

      {rows.length > 0 ? (
        <View
          wrap={false}
          style={[styles.tableRow, styles.highlightFooterRow]}
        >
          {headers.map((header, index) => {
            let value = ''
            if (index === 0) value = footerLabel
            else if (header.key.startsWith('size:')) {
              const size = header.key.slice(5)
              const total = footerSizes[size] ?? 0
              value = total !== 0 ? bagFmt.format(total) : ''
            } else if (header.key === 'rowBags') {
              value = rowBagsTotal > 0 ? bagFmt.format(rowBagsTotal) : ''
            } else if (header.key === 'runningTotal') {
              value = bagFmt.format(closingBalance)
            }
            return (
              <View
                key={header.key}
                style={[styles.ledgerCellBase, { flex: header.flex }]}
              >
                <Text
                  style={
                    index === 0 ? styles.footerTotalLabel : styles.tableCellBold
                  }
                >
                  {value}
                </Text>
              </View>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}

function CenteredLetterhead({
  storageName,
  storageLocation,
  coldStorageLogo,
  generatedAt,
}: {
  storageName: string
  storageLocation?: string
  coldStorageLogo?: string
  generatedAt: string
}) {
  return (
    <View>
      <View style={styles.letterhead}>
        <View style={styles.headerLeft}>
          {coldStorageLogo ? (
            <Image src={coldStorageLogo} style={styles.logoMark} />
          ) : (
            <View style={styles.logoFallback}>
              <Text style={styles.logoFallbackText}>
                {storageName?.charAt(0) || 'C'}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.headerCenter}>
          <Text style={styles.storageName}>{storageName}</Text>
          {storageLocation ? (
            <Text style={styles.storageMeta}>{storageLocation}</Text>
          ) : null}
          <Text style={styles.reportTitleHeader}>Farmer Stock Ledger</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.docRefBlock}>
            <Text style={styles.docRefLabel}>Generated On</Text>
            <Text style={styles.docRefValue}>{generatedAt}</Text>
          </View>
        </View>
      </View>
      <View style={styles.headerDivider} />
      <View style={styles.headerDividerThin} />
    </View>
  )
}

function LedgerReportFooter() {
  return (
    <View style={styles.footer} fixed>
      <View style={styles.footerRule} />
      <View style={styles.footerRow}>
        <View style={styles.footerColLeft}>
          <Text style={styles.footerDisclosure}>Computer-generated ledger.</Text>
        </View>
        <View style={styles.footerColCenter}>
          <Text style={styles.footerBrandText}>
            Powered by <Text style={styles.footerBrandHighlight}>Coldop</Text>
          </Text>
        </View>
        <View style={styles.footerColRight}>
          <Text
            style={styles.footerPage}
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </View>
    </View>
  )
}

function CoverPage(props: Props) {
  const { farmer, stats, stockSummary, coldStorageName, coldStorageAddress, coldStorageLogo, generatedAt } =
    props

  return (
    <Page size="A4" orientation="landscape" style={styles.page} wrap>
      <CenteredLetterhead
        storageName={coldStorageName}
        storageLocation={coldStorageAddress}
        coldStorageLogo={coldStorageLogo}
        generatedAt={generatedAt}
      />

      <View style={styles.farmerSection}>
        <View style={styles.farmerCol}>
          <Text style={styles.reportEyebrow}>Account Of</Text>
          <Text style={styles.farmerName}>{farmer.name}</Text>
          <Text style={styles.farmerAddress}>{farmer.address}</Text>
          <Text style={styles.farmerMobile}>{farmer.phoneNumber}</Text>
          <Text style={[styles.farmerMobile, { fontWeight: 400, color: COLOR.inkSoft }]}>
            Account #{farmer.accountNumber}
          </Text>
        </View>

        <View style={styles.farmerColRight}>
          <View style={styles.statBlock}>
            <View style={styles.statHeader}>
              <View style={styles.iconBoxIncoming}>
                <Svg width="10" height="10" viewBox="0 0 24 24">
                  <Path
                    d="M7 17L17 7 M7 17V8 M7 17H16"
                    stroke={COLOR.accent}
                    strokeWidth="2.5"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
              <Text style={styles.statLabel}>Incoming</Text>
            </View>
            <Text style={styles.statMainVal}>
              {bagFmt.format(stats.incoming.gatePasses)} gate passes
            </Text>
            <Text style={[styles.statSubVal, { marginBottom: 2 }]}>
              {bagFmt.format(stats.incoming.bags)} bags
            </Text>
            <Text style={styles.statSubVal}>
              {bagFmt.format(stats.incoming.internalBags)} bags (internal)
            </Text>
          </View>

          <View style={styles.statBlock}>
            <View style={styles.statHeader}>
              <View style={styles.iconBoxOutgoing}>
                <Svg width="10" height="10" viewBox="0 0 24 24">
                  <Path
                    d="M17 7L7 17 M17 7V16 M17 7H8"
                    stroke={COLOR.inkSoft}
                    strokeWidth="2.5"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
              <Text style={styles.statLabel}>Outgoing</Text>
            </View>
            <Text style={styles.statMainVal}>
              {bagFmt.format(stats.outgoing.gatePasses)} gate passes
            </Text>
            <Text style={[styles.statSubVal, { marginBottom: 2 }]}>
              {bagFmt.format(stats.outgoing.bags)} bags
            </Text>
            <Text style={styles.statSubVal}>
              {bagFmt.format(stats.outgoing.internalBags)} bags (internal)
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTick} />
        <Text style={styles.sectionTitle}>Stock Summary</Text>
        <View style={styles.sectionRule} />
      </View>
      <SummaryTable summary={stockSummary} />

      <LedgerReportFooter />
    </Page>
  )
}

function LedgerPage({
  title,
  rows,
  footerLabel,
  footerSizes,
  closingBalance,
  rowBagsTotal,
  sizeColumns,
  showStockFilter,
  showMarka,
}: {
  title: string
  rows: StockLedgerPdfRow[]
  footerLabel: string
  footerSizes: Record<string, number>
  closingBalance: number
  rowBagsTotal: number
  sizeColumns: string[]
  showStockFilter: boolean
  showMarka: boolean
}) {
  return (
    <Page size="A4" orientation="landscape" style={styles.page} wrap>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTick} />
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionRule} />
      </View>
      <LedgerTable
        rows={rows}
        sizeColumns={sizeColumns}
        showStockFilter={showStockFilter}
        showMarka={showMarka}
        footerLabel={footerLabel}
        footerSizes={footerSizes}
        closingBalance={closingBalance}
        rowBagsTotal={rowBagsTotal}
      />
      <LedgerReportFooter />
    </Page>
  )
}

export default function StockLedgerReportPdf(props: Props) {
  return (
    <Document
      author="Coldop"
      keywords="cold storage, stock ledger, farmer report"
      subject="Farmer Stock Ledger"
      title={`${props.coldStorageName} - Ledger`}
    >
      <CoverPage {...props} />
      <LedgerPage
        title="Incoming Details"
        rows={props.incomingLedger}
        footerLabel={props.incomingFooterLabel}
        footerSizes={props.incomingFooterSizes}
        closingBalance={props.incomingClosingBalance}
        rowBagsTotal={props.stats.incoming.bags}
        sizeColumns={props.sizeColumns}
        showStockFilter={props.showStockFilter}
        showMarka={props.showMarka}
      />
      <LedgerPage
        title="Outgoing Details"
        rows={props.outgoingLedger}
        footerLabel={props.outgoingFooterLabel}
        footerSizes={props.outgoingFooterSizes}
        closingBalance={props.outgoingClosingBalance}
        rowBagsTotal={props.stats.outgoing.bags}
        sizeColumns={props.sizeColumns}
        showStockFilter={props.showStockFilter}
        showMarka={props.showMarka}
      />
    </Document>
  )
}
