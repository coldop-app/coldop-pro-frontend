import { Ban } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { Voucher } from '@/features/finances/types'

type CancelVoucherDialogProps = {
  onOpenChange: (open: boolean) => void
  voucher: Voucher
  onConfirm: () => void
  isPending: boolean
}

/** Parent closes on success so failures keep the dialog open. */
export function CancelVoucherDialog({
  onOpenChange,
  voucher,
  onConfirm,
  isPending,
}: CancelVoucherDialogProps) {
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="bg-destructive/10 text-destructive mb-2 flex size-10 items-center justify-center rounded-full">
            <Ban className="size-5" />
          </div>
          <DialogTitle>Cancel voucher #{voucher.voucherNo}?</DialogTitle>
          <DialogDescription>
            This cancels the journal entry for{' '}
            <span className="text-foreground font-medium tabular-nums">
              {formatInr(voucher.amount)}
            </span>{' '}
            ({voucher.debit} → {voucher.credit}). Cancelled vouchers no longer affect balances.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Keep
          </Button>
          <Button type="button" variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending ? 'Cancelling…' : 'Cancel Voucher'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
