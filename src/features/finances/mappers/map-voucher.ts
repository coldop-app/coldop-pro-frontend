import type { Voucher, VoucherApiRecord } from '@/features/finances/types'

export function mapVoucherApiToUi(record: VoucherApiRecord): Voucher {
  return {
    id: record.id,
    voucherNo: record.voucherNumber,
    date: record.voucherDate,
    voucherType: record.voucherType,
    status: record.status,
    debit: record.debit.name,
    credit: record.credit.name,
    debitLedgerId: record.debit.ledgerId,
    creditLedgerId: record.credit.ledgerId,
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

export function sourceTypeLabel(sourceType: string): string {
  const words = sourceType.replace(/[_-]+/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'System'
}
