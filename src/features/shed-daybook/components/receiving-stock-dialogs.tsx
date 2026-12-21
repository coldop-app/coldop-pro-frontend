import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { toDateKey } from '@/features/finances/shared/date-keys'
import { useChambers } from '@/features/settings/hooks/use-chambers'
import { useCommodities } from '@/features/settings/hooks/use-commodities'
import type { ShedGatePassCardView } from '@/features/shed-daybook/types'
import {
  gradeReceiving,
  moveReceivingToChamber,
} from '@/features/trading/api.ts'
import { TradingSelectField, tradingErrorMessage } from '@/features/trading/ui.tsx'

function remainingBags(entry: ShedGatePassCardView): number {
  return entry.lots.reduce((sum, lot) => sum + lot.currentQuantity, 0)
}

export function ReceivingGradeDialog({
  entry,
  organizationId,
  onOpenChange,
  onSaved,
}: {
  entry: ShedGatePassCardView | null
  organizationId: string
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const commodities = useCommodities(organizationId)
  const commodity = (commodities.data ?? []).find((row) => row.id === entry?.commodityId)
  const sizes = (commodity?.sizes ?? []).filter((size) => size.active)
  const sizeKey = sizes.map((size) => size.id).join(',')
  const firstSizeId = sizes[0]?.id ?? ''
  const [gradeSizeId, setGradeSizeId] = useState('')
  const [gradeQty, setGradeQty] = useState('1')
  const [pending, setPending] = useState(false)
  const remaining = entry ? remainingBags(entry) : 0

  useEffect(() => {
    if (!entry) return
    setGradeSizeId(firstSizeId)
    setGradeQty(String(remaining || 1))
  }, [entry, remaining, firstSizeId, sizeKey])

  return (
    <Dialog
      open={entry !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onOpenChange(false)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Grade receiving</DialogTitle>
          <DialogDescription>
            Graded restock stays company-owned and tagged with the source ledger.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          <TradingSelectField
            id="grade-size"
            label="Output bag size"
            value={gradeSizeId}
            onValueChange={setGradeSizeId}
            placeholder="Select bag size"
            options={sizes.map((row) => ({
              value: row.id,
              label: row.name,
            }))}
          />
          <Field>
            <FieldLabel htmlFor="grade-qty">Quantity</FieldLabel>
            <Input
              id="grade-qty"
              value={gradeQty}
              onChange={(event) => setGradeQty(event.target.value)}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!entry || !gradeSizeId) {
                toast.add({ type: 'error', title: 'Select an output bag size.' })
                return
              }
              setPending(true)
              void gradeReceiving(entry.id, {
                organizationId,
                entryDate: toDateKey(new Date()),
                outputs: [
                  {
                    commoditySizeId: gradeSizeId,
                    quantity: Number(gradeQty || remaining || 1),
                  },
                ],
              })
                .then(() => {
                  onOpenChange(false)
                  toast.add({ type: 'success', title: 'Company stock graded' })
                  onSaved()
                })
                .catch((error: unknown) => {
                  toast.add({
                    type: 'error',
                    title: tradingErrorMessage(error, 'Could not grade receiving'),
                  })
                })
                .finally(() => setPending(false))
            }}
          >
            Save grading
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function ReceivingMoveDialog({
  entry,
  organizationId,
  onOpenChange,
  onSaved,
}: {
  entry: ShedGatePassCardView | null
  organizationId: string
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const chambers = useChambers(organizationId)
  const [chamberId, setChamberId] = useState('')
  const [moveQty, setMoveQty] = useState('1')
  const [pending, setPending] = useState(false)
  const remaining = entry ? remainingBags(entry) : 0

  useEffect(() => {
    if (!entry) return
    setMoveQty(String(remaining || 1))
  }, [entry, remaining])

  return (
    <Dialog
      open={entry !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onOpenChange(false)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move to chamber</DialogTitle>
          <DialogDescription>
            Incoming company stock into a chamber reduces the receiving quantity by the same
            amount.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          <TradingSelectField
            id="move-chamber"
            label="Chamber"
            value={chamberId}
            onValueChange={setChamberId}
            placeholder="Select chamber"
            options={(chambers.data ?? []).map((row) => ({
              value: row.chamber.id,
              label: row.chamber.name ?? row.chamber.id,
            }))}
          />
          <Field>
            <FieldLabel htmlFor="move-qty">Quantity</FieldLabel>
            <Input
              id="move-qty"
              value={moveQty}
              onChange={(event) => setMoveQty(event.target.value)}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!entry || !chamberId) {
                toast.add({ type: 'error', title: 'Select a chamber.' })
                return
              }
              setPending(true)
              void moveReceivingToChamber(entry.id, {
                organizationId,
                entryDate: toDateKey(new Date()),
                chamberId,
                quantity: Number(moveQty || remaining || 1),
              })
                .then(() => {
                  onOpenChange(false)
                  toast.add({
                    type: 'success',
                    title: 'Stock moved and receiving quantity reduced',
                  })
                  onSaved()
                })
                .catch((error: unknown) => {
                  toast.add({
                    type: 'error',
                    title: tradingErrorMessage(error, 'Could not move stock into a chamber'),
                  })
                })
                .finally(() => setPending(false))
            }}
          >
            Move and reduce quantity
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
