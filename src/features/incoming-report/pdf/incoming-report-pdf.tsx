import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from '@react-pdf/renderer'
import {
  formatExportCell,
  type IncomingReportExportCell,
  type IncomingReportExportColumn,
  type IncomingReportPdfData,
} from '@/features/incoming-report/utils/build-incoming-report-pdf-data'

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
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 46,
    paddingHorizontal: 28,
    fontFamily: 'Inter',
    fontWeight: 400,
    backgroundColor: COLOR.paper,
    color: COLOR.ink,
  },
  letterhead: { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
  headerLeft: { flex: 1, alignItems: 'flex-start', justifyContent: 'center' },
  headerCenter: { flex: 2, alignItems: 'center', justifyContent: 'center' },
  headerRight: { flex: 1, alignItems: 'flex-end', justifyContent: 'center' },
  logoMark: { width: 44, height: 44, objectFit: 'contain' },
  logoFallback: {
    width: 44,
    height: 44,
    borderRadius: 6,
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
    fontSize: 24,
    fontFamily: 'Outfit',
    fontWeight: 700,
    color: COLOR.ink,
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  storageMeta: {
    fontSize: 8.5,
    color: COLOR.inkSoft,
    marginTop: 3,
    letterSpacing: 0.5,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  reportTitle: {
    fontSize: 10.5,
    color: COLOR.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginTop: 6,
    fontFamily: 'Inter',
    fontWeight: 700,
    textAlign: 'center',
  },
  docRefLabel: {
    fontSize: 7,
    color: COLOR.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  docRefValue: {
    fontSize: 8.5,
    color: COLOR.ink,
    fontFamily: 'Inter',
    fontWeight: 700,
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
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  filterBlock: { flex: 1, paddingRight: 16 },
  eyebrow: {
    fontSize: 7,
    color: COLOR.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: 3,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  filterText: { fontSize: 8.5, color: COLOR.inkSoft, lineHeight: 1.45 },
  statBlock: { marginLeft: 24, alignItems: 'flex-end' },
  statValue: {
    fontSize: 13,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
  },
  statLabel: { fontSize: 8, color: COLOR.inkSoft, marginTop: 1 },
  table: {
    width: '100%',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLOR.hairline,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: COLOR.wash,
    borderBottomWidth: 1,
    borderBottomColor: COLOR.hairline,
    paddingTop: 6,
    paddingBottom: 6,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.hairline,
    paddingTop: 5,
    paddingBottom: 5,
    alignItems: 'flex-start',
  },
  totalsRow: {
    backgroundColor: COLOR.accentWash,
    borderLeftWidth: 3,
    borderLeftColor: COLOR.accent,
    borderTopWidth: 0.75,
    borderTopColor: COLOR.hairlineStrong,
    borderBottomWidth: 0,
  },
  cell: {
    justifyContent: 'center',
    paddingVertical: 1,
    paddingHorizontal: 4,
  },
  headerText: {
    fontSize: 6.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  dataText: { fontSize: 7.5, color: COLOR.ink, fontFamily: 'Inter' },
  boldText: {
    fontSize: 7.5,
    color: COLOR.ink,
    fontFamily: 'Inter',
    fontWeight: 700,
  },
  totalsLabel: {
    fontSize: 7.5,
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subText: { fontSize: 6, color: COLOR.inkSoft, marginTop: 1 },
  footer: { position: 'absolute', bottom: 18, left: 28, right: 28 },
  footerRule: {
    borderTopWidth: 0.5,
    borderTopColor: COLOR.hairline,
    marginBottom: 6,
  },
  footerRow: { flexDirection: 'row', alignItems: 'center' },
  footerLeft: { flex: 1, alignItems: 'flex-start' },
  footerCenter: { flex: 1, alignItems: 'center' },
  footerRight: { flex: 1, alignItems: 'flex-end' },
  footerDisclosure: { fontSize: 7, color: COLOR.inkMuted },
  footerBrand: { fontSize: 7.5, color: COLOR.inkSoft },
  footerBrandHighlight: {
    fontFamily: 'Inter',
    fontWeight: 700,
    color: COLOR.accent,
  },
  footerPage: { fontSize: 7.5, color: COLOR.inkSoft },
})

type Props = IncomingReportPdfData & {
  coldStorageName: string
  coldStorageAddress?: string
  coldStorageLogo?: string
}

const WIDE_COLUMNS: Record<string, number> = {
  farmer: 1.5,
  address: 1.7,
  remarks: 1.5,
  createdBy: 1.2,
  date: 1.1,
  type: 1.1,
  gatePassNo: 0.95,
  parchi: 1,
  commodity: 1.1,
  variety: 1.1,
  marka: 1.1,
  truckNumber: 1.1,
}

function columnFlex(column: IncomingReportExportColumn): number {
  if (column.kind === 'size') return 0.95
  if (column.kind === 'number') return 0.8
  return WIDE_COLUMNS[column.id] ?? 0.9
}

function renderStackedCell(value: IncomingReportExportCell, bold: boolean) {
  const text = formatExportCell(value)
  const lines = text.split('\n').filter((line) => line.length > 0)
  if (lines.length <= 1) {
    return <Text style={bold ? styles.boldText : styles.dataText}>{text || '—'}</Text>
  }
  return (
    <View>
      <Text style={bold ? styles.boldText : styles.dataText}>{lines[0]}</Text>
      {lines.slice(1).map((line, index) => (
        <Text key={`${index}-${line}`} style={styles.subText}>
          {line}
        </Text>
      ))}
    </View>
  )
}

function ReportFooter() {
  return (
    <View style={styles.footer} fixed>
      <View style={styles.footerRule} />
      <View style={styles.footerRow}>
        <View style={styles.footerLeft}>
          <Text style={styles.footerDisclosure}>Computer-generated report.</Text>
        </View>
        <View style={styles.footerCenter}>
          <Text style={styles.footerBrand}>
            Powered by <Text style={styles.footerBrandHighlight}>Coldop</Text>
          </Text>
        </View>
        <View style={styles.footerRight}>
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

function Letterhead({
  coldStorageName,
  coldStorageAddress,
  coldStorageLogo,
  generatedAt,
  title,
}: Pick<
  Props,
  'coldStorageName' | 'coldStorageAddress' | 'coldStorageLogo' | 'generatedAt' | 'title'
>) {
  return (
    <View>
      <View style={styles.letterhead}>
        <View style={styles.headerLeft}>
          {coldStorageLogo ? (
            <Image src={coldStorageLogo} style={styles.logoMark} />
          ) : (
            <View style={styles.logoFallback}>
              <Text style={styles.logoFallbackText}>
                {coldStorageName?.charAt(0) || 'C'}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.headerCenter}>
          <Text style={styles.storageName}>{coldStorageName}</Text>
          {coldStorageAddress ? (
            <Text style={styles.storageMeta}>{coldStorageAddress}</Text>
          ) : null}
          <Text style={styles.reportTitle}>{title}</Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.docRefLabel}>Generated On</Text>
          <Text style={styles.docRefValue}>{generatedAt}</Text>
        </View>
      </View>
      <View style={styles.headerDivider} />
      <View style={styles.headerDividerThin} />
    </View>
  )
}

export default function IncomingReportPdf(props: Props) {
  const { columns, rows, totals } = props
  const bagFmt = new Intl.NumberFormat('en-IN')

  return (
    <Document
      author="Coldop"
      keywords="cold storage, incoming gate pass, report"
      subject={props.title}
      title={`${props.coldStorageName} - ${props.title}`}
    >
      <Page size="A4" orientation="landscape" style={styles.page} wrap>
        <Letterhead
          coldStorageName={props.coldStorageName}
          coldStorageAddress={props.coldStorageAddress}
          coldStorageLogo={props.coldStorageLogo}
          generatedAt={props.generatedAt}
          title={props.title}
        />

        <View style={styles.summaryRow}>
          <View style={styles.filterBlock}>
            <Text style={styles.eyebrow}>Filters</Text>
            <Text style={styles.filterText}>
              {props.filterSummary.join('  ·  ')}
            </Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={styles.statValue}>{bagFmt.format(props.rowCount)}</Text>
            <Text style={styles.statLabel}>gate passes</Text>
          </View>
          <View style={styles.statBlock}>
            <Text style={styles.statValue}>{bagFmt.format(props.totalBags)}</Text>
            <Text style={styles.statLabel}>
              {props.quantityModeLabel.toLowerCase()} bags
            </Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow} fixed>
            {columns.map((column) => (
              <View
                key={column.id}
                style={[styles.cell, { flex: columnFlex(column) }]}
              >
                <Text style={styles.headerText}>{column.label}</Text>
              </View>
            ))}
          </View>

          {rows.map((row, rowIndex) => (
            <View key={rowIndex} wrap={false} style={styles.tableRow}>
              {columns.map((column, columnIndex) => (
                <View
                  key={column.id}
                  style={[styles.cell, { flex: columnFlex(column) }]}
                >
                  {renderStackedCell(
                    row[columnIndex] ?? '',
                    column.id === 'farmer' ||
                      column.id === 'gatePassNo' ||
                      column.id === 'totalBags',
                  )}
                </View>
              ))}
            </View>
          ))}

          <View wrap={false} style={[styles.tableRow, styles.totalsRow]}>
            {columns.map((column, columnIndex) => {
              const value = totals[columnIndex] ?? ''
              const isLabel = value === 'Totals'
              return (
                <View
                  key={column.id}
                  style={[styles.cell, { flex: columnFlex(column) }]}
                >
                  <Text style={isLabel ? styles.totalsLabel : styles.boldText}>
                    {formatExportCell(value)}
                  </Text>
                </View>
              )
            })}
          </View>
        </View>

        <ReportFooter />
      </Page>
    </Document>
  )
}
