import type { IncomingGatePassEditChange } from '@/features/incoming/types'

const FIELD_LABELS: Record<string, string> = {
  farmer: 'Farmer',
  farmerAccountId: 'Farmer',
  commodity: 'Commodity',
  commodityId: 'Commodity',
  variety: 'Variety',
  varietyId: 'Variety',
  stockFilter: 'Stock filter',
  stockFilterOptionId: 'Stock filter',
  entryDate: 'Entry date',
  manualParchiNumber: 'Manual parchi',
  truckNumber: 'Truck number',
  fromLocation: 'From',
  toLocation: 'To',
  remarks: 'Remarks',
  charges: 'Labour charges',
  recoverChargeIds: 'Farmer recoveries',
  labourThekedar: 'Labour thekedar',
  labourThekedarLedgerId: 'Labour thekedar',
  bagSize: 'Bag size',
  commoditySizeId: 'Bag size',
  quantity: 'Quantity',
  initialQuantity: 'Quantity',
  weight: 'Weight',
  initialWeight: 'Weight',
  chamber: 'Chamber',
  chamberId: 'Chamber',
  floor: 'Floor',
  floorId: 'Floor',
  row: 'Row',
  lotNumber: 'Lot number',
  source: 'Source lot',
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function humanizePath(path: string): string {
  if (FIELD_LABELS[path]) return FIELD_LABELS[path]
  if (path === 'lot.added') return 'Lot added'
  if (path === 'lot.removed') return 'Lot removed'

  const chargeThekedar = path.match(/^charges\.(.+)\.labourThekedar$/)
  if (chargeThekedar) return `${chargeThekedar[1]} · Labour thekedar`

  // New labeled paths: lot.<sizeLabel>.quantity
  const labeledLot = path.match(/^lot\.(.+)\.(.+)$/)
  if (labeledLot) {
    const [, sizeLabel, field] = labeledLot
    const fieldLabel = FIELD_LABELS[field] ?? field
    if (UUID_RE.test(sizeLabel)) return `Lot · ${fieldLabel}`
    return `Lot · ${sizeLabel} · ${fieldLabel}`
  }

  // Legacy paths: lots.<uuid>.field or lots.new...
  const legacyLot = path.match(/^lots\.([^.]+)(?:\.(.+))?$/)
  if (legacyLot) {
    const [, lotKey, field] = legacyLot
    if (!field) {
      return lotKey.startsWith('new.') ? 'Lot added' : 'Lot removed'
    }
    const fieldLabel = FIELD_LABELS[field] ?? field
    return `Lot · ${fieldLabel}`
  }

  return path
}

function looksLikeId(value: string): boolean {
  return UUID_RE.test(value.trim())
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Format `YYYY-MM-DD` entry dates as `d MMM yyyy` for readable diff cells. */
function formatIsoDate(value: string): string | null {
  if (!ISO_DATE_RE.test(value)) return null
  const parsed = new Date(`${value}T00:00:00+05:30`)
  if (Number.isNaN(parsed.getTime())) return null
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(parsed)
}

function formatValue(value: unknown): string {
  if (value == null || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (typeof value === 'number') return value.toLocaleString('en-IN')
  if (typeof value === 'string') {
    if (looksLikeId(value)) return '—'
    const asDate = formatIsoDate(value)
    if (asDate) return asDate
    return value
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '—'
    const parts = value
      .map((item) => formatValue(item))
      .filter((item) => item !== '—')
    return parts.length > 0 ? parts.join(', ') : '—'
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    const parts = Object.entries(record)
      .filter(([, v]) => v != null && v !== '')
      .map(([key, v]) => {
        const formatted = formatValue(v)
        if (formatted === '—') return null
        return `${FIELD_LABELS[key] ?? key}: ${formatted}`
      })
      .filter((part): part is string => part != null)
    return parts.length > 0 ? parts.join(' · ') : '—'
  }
  return String(value)
}

export function formatEditChange(change: IncomingGatePassEditChange): {
  label: string
  from: string
  to: string
} {
  return {
    label: humanizePath(change.path),
    from: formatValue(change.from),
    to: formatValue(change.to),
  }
}

/** Short device summary from User-Agent. */
export function summarizeUserAgent(userAgent: string | null | undefined): string {
  if (!userAgent?.trim()) return 'Unknown device'
  const ua = userAgent

  let browser = 'Browser'
  if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome'
  else if (/Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari'

  let os = 'device'
  if (/iPhone|iPad/i.test(ua)) os = 'iOS'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/Mac OS X/i.test(ua)) os = 'macOS'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Linux/i.test(ua)) os = 'Linux'

  return `${browser} on ${os}`
}
