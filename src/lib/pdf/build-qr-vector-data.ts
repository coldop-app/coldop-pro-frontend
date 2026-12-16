import { encode } from 'uqr'

/**
 * Vector QR module data: `size` modules per side and a single SVG path drawing
 * every dark module in a `size × size` unit grid (quiet zone excluded).
 */
export type QrVectorData = {
  size: number
  path: string
}

/** Encode `payload` into QR module path data for @react-pdf Svg rendering. */
export function buildQrVectorData(payload: string): QrVectorData {
  // Border is drawn by the PDF sticker's SVG viewBox quiet zone, not here.
  const qr = encode(payload, { ecc: 'M', border: 0 })
  const parts: string[] = []

  for (let y = 0; y < qr.size; y += 1) {
    const row = qr.data[y]
    for (let x = 0; x < qr.size; x += 1) {
      if (row[x]) {
        parts.push(`M${x} ${y}h1v1h-1z`)
      }
    }
  }

  return {
    size: qr.size,
    path: parts.join(''),
  }
}
