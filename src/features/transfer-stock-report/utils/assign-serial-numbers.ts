type SerialNumberSource = {
  entryDate: string
  transferNumber: number
}

function parseReportDate(value: string): number | null {
  const timestamp = new Date(value).getTime()

  return Number.isNaN(timestamp) ? null : timestamp
}

/**
 * Assigns a 1-based `serialNo` ordered by entry date (asc), then transfer
 * number (asc). Rows with an unparseable date sort last; ties keep input order.
 */
export function assignTransferStockReportSerialNumbers<
  T extends SerialNumberSource,
>(rows: readonly T[]): Array<T & { serialNo: number }> {
  const ordered = rows.map((row, index) => ({
    row,
    index,
    timestamp: parseReportDate(row.entryDate),
  }))

  ordered.sort((left, right) => {
    const leftInvalid = left.timestamp == null
    const rightInvalid = right.timestamp == null

    if (leftInvalid !== rightInvalid) return leftInvalid ? 1 : -1

    if (
      left.timestamp != null &&
      right.timestamp != null &&
      left.timestamp !== right.timestamp
    ) {
      return left.timestamp - right.timestamp
    }

    const transferDiff = left.row.transferNumber - right.row.transferNumber
    if (transferDiff !== 0) return transferDiff

    return left.index - right.index
  })

  return ordered.map(({ row }, serialIndex) => ({
    ...row,
    serialNo: serialIndex + 1,
  }))
}
