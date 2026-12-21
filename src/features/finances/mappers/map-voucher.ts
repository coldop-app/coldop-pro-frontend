import type { Voucher, VoucherApiRecord, VoucherLine } from '@/features/finances/types'

function namesForSide(lines: VoucherLine[], side: VoucherLine['side']): string {
  return lines
    .filter((line) => line.side === side)
    .map((line) => line.name)
    .join(', ')
}

export function mapVoucherApiToUi(record: VoucherApiRecord): Voucher {
  const lines = record.lines?.length
    ? record.lines
    : [
        {
          ledgerId: record.debit.ledgerId,
          name: record.debit.name,
          side: 'debit' as const,
          amount: record.debit.amount,
        },
        {
          ledgerId: record.credit.ledgerId,
          name: record.credit.name,
          side: 'credit' as const,
          amount: record.credit.amount,
        },
      ]
  return {
    id: record.id,
    voucherNo: record.voucherNumber,
    date: record.voucherDate,
    voucherType: record.voucherType,
    status: record.status,
    debit: namesForSide(lines, 'debit') || record.debit.name,
    credit: namesForSide(lines, 'credit') || record.credit.name,
    debitLedgerId: record.debit.ledgerId,
    creditLedgerId: record.credit.ledgerId,
    lines,
    amount: record.amount,
    narration: record.narration ?? '',
    sourceType: record.sourceType,
  }
}

/** Vouchers posted by other modules (gate passes, billing) are locked server-side. */
export function isSystemVoucher(voucher: Pick<Voucher, 'sourceType'>): boolean {
  return Boolean(voucher.sourceType)
}

export function canEditVoucher(voucher: Voucher): boolean {
  return voucher.status !== 'cancelled' && !isSystemVoucher(voucher)
}

export function isMultiLineJournal(voucher: Voucher): boolean {
  const debitCount = voucher.lines.filter((line) => line.side === 'debit').length
  const creditCount = voucher.lines.filter((line) => line.side === 'credit').length
  return voucher.voucherType === 'journal' && (debitCount > 1 || creditCount > 1)
}

export function sourceTypeLabel(sourceType: string): string {
  const words = sourceType.replace(/[_-]+/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'System'
}
