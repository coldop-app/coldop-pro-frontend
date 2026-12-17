import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Ledger } from '@/features/finances/types'

type DeleteLedgerDialogProps = {
  onOpenChange: (open: boolean) => void
  ledger: Ledger
  onConfirm: () => void
  isPending: boolean
}

/** Parent closes on success so failures (e.g. ledger used by charges) keep the dialog open. */
export function DeleteLedgerDialog({
  onOpenChange,
  ledger,
  onConfirm,
  isPending,
}: DeleteLedgerDialogProps) {
  const blocked = ledger.transactionCount > 0

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="bg-destructive/10 text-destructive mb-2 flex size-10 items-center justify-center rounded-full">
            <Trash2 className="size-5" />
          </div>
          <DialogTitle>Delete ledger “{ledger.name}”?</DialogTitle>
          <DialogDescription>
            {blocked
              ? `This ledger has ${ledger.transactionCount} linked transaction${ledger.transactionCount === 1 ? '' : 's'} and cannot be deleted.`
              : `This will permanently remove the ${ledger.type} / ${ledger.category} ledger. This action cannot be undone.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={blocked || isPending}
            onClick={onConfirm}
          >
            {isPending ? 'Deleting…' : 'Delete Ledger'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
