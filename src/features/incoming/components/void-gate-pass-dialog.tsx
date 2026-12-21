import { useState } from 'react'
import { Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'

const REASON_MAX_LENGTH = 500

/** Minimal gate-pass shape for the void confirmation dialog. */
export type VoidableGatePass = {
  id: string
  gatePassNumber: number
  farmerName: string
  isStockTransfer?: boolean
  kind?:
    | 'incoming'
    | 'outgoing'
    | 'storage-to-shed'
    | 'direct-entry-to-shed'
    | 'receiving-gate-pass'
    | 'shed-grading'
    | 'shed-dispatch'
}

type VoidGatePassDialogProps = {
  gatePass: VoidableGatePass | null
  onOpenChange: (open: boolean) => void
  onConfirm: (gatePass: VoidableGatePass, reason: string | undefined) => void
  isPending: boolean
}

export function VoidGatePassDialog({
  gatePass,
  onOpenChange,
  onConfirm,
  isPending,
}: VoidGatePassDialogProps) {
  return (
    <Dialog open={gatePass !== null} onOpenChange={(open) => !isPending && onOpenChange(open)}>
      <DialogContent>
        {/* Keyed so the reason resets for every gate pass. */}
        {gatePass ? (
          <VoidGatePassForm
            key={gatePass.id}
            gatePass={gatePass}
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
            isPending={isPending}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function voidDescription(gatePass: VoidableGatePass): string {
  if (gatePass.isStockTransfer) {
    return `This voids both sides of the stock transfer for ${gatePass.farmerName}: source stock is restored and the destination incoming pass is voided. The passes stay in the daybook marked as voided and cannot be restored.`
  }
  if (gatePass.kind === 'outgoing') {
    return `This restores source lot quantities and reverses labour entries posted for ${gatePass.farmerName}. The gate pass stays in the daybook marked as voided and cannot be restored.`
  }
  if (gatePass.kind === 'storage-to-shed') {
    return `This restores chamber stock and reverses SHED labour entries posted for ${gatePass.farmerName}. The gate pass stays in the daybook marked as voided and cannot be restored.`
  }
  if (gatePass.kind === 'direct-entry-to-shed') {
    return `This removes shed intake lots and reverses SHED labour entries posted for ${gatePass.farmerName}. The entry stays in the daybook marked as voided and cannot be restored.`
  }
  if (gatePass.kind === 'shed-grading') {
    return `This restores source shed bags, voids the grading restock, and reverses SHED labour entries posted for ${gatePass.farmerName}. The grading stays in the daybook marked as voided and cannot be restored.`
  }
  if (gatePass.kind === 'shed-dispatch') {
    return `This restores shed floor quantities for ${gatePass.farmerName}. The dispatch stays in the daybook marked as voided and cannot be restored.`
  }
  return `This reverses the rent bill and labour entries posted for ${gatePass.farmerName}. The gate pass stays in the daybook marked as voided and cannot be restored.`
}

function VoidGatePassForm({
  gatePass,
  onCancel,
  onConfirm,
  isPending,
}: {
  gatePass: VoidableGatePass
  onCancel: () => void
  onConfirm: VoidGatePassDialogProps['onConfirm']
  isPending: boolean
}) {
  const [reason, setReason] = useState('')

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        const trimmed = reason.trim()
        onConfirm(gatePass, trimmed === '' ? undefined : trimmed)
      }}
    >
      <DialogHeader>
        <DialogTitle>
          Void gate pass #{gatePass.gatePassNumber.toLocaleString('en-IN')}?
        </DialogTitle>
        <DialogDescription>{voidDescription(gatePass)}</DialogDescription>
      </DialogHeader>

      <Field>
        <FieldLabel htmlFor="void-gate-pass-reason">Reason (optional)</FieldLabel>
        <Textarea
          id="void-gate-pass-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={REASON_MAX_LENGTH}
          placeholder="e.g. Entered against the wrong farmer"
          className="min-h-24 resize-y"
          disabled={isPending}
        />
        <FieldDescription>
          {reason.length}/{REASON_MAX_LENGTH}
        </FieldDescription>
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          Keep gate pass
        </Button>
        <Button type="submit" variant="destructive" disabled={isPending}>
          {isPending ? <Loader2Icon className="animate-spin" /> : null}
          {isPending ? 'Voiding…' : 'Void gate pass'}
        </Button>
      </DialogFooter>
    </form>
  )
}
