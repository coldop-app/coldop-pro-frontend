import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatAmount } from '@/features/finances/shared/format-currency'
import type { TradingDocument } from '@/features/trading/api.ts'
import {
  defaultQuantity,
  formatBags,
  matchingRate,
  productText,
  quantityIssue,
  type LinkKind,
  type StockMovement,
} from '@/features/trading/linking.ts'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn } from '@/lib/utils'

export type LinkSheetState = {
  kind: LinkKind
  documentId?: string
  movementId?: string
}

export function LinkSheet({
  open,
  kind,
  documents,
  movements,
  documentId,
  movementId,
  pending,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  kind: LinkKind
  documents: TradingDocument[]
  movements: StockMovement[]
  documentId?: string
  movementId?: string
  pending: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (documentId: string, movementId: string, quantity: number) => void
}) {
  const isMobile = useIsMobile()
  const initialDocumentId = documentId ?? (documents.length === 1 ? documents[0].id : '')
  const initialMovementId = movementId ?? (movements.length === 1 ? movements[0].id : '')
  const initialDocument = documents.find((row) => row.id === initialDocumentId)
  const initialMovement = movements.find((row) => row.id === initialMovementId)
  const [selectedDocumentId, setSelectedDocumentId] = useState(initialDocumentId)
  const [selectedMovementId, setSelectedMovementId] = useState(initialMovementId)
  const [quantity, setQuantity] = useState(
    initialDocument && initialMovement
      ? defaultQuantity(initialMovement.bags, initialDocument.remainingQuantity ?? 0)
      : '',
  )

  const stockLabel = kind === 'purchase' ? 'Receiving pass' : 'Dispatch'
  const documentNoun = kind === 'purchase' ? 'Purchase' : 'Booking'
  const actionLabel = kind === 'purchase' ? 'Link receive' : 'Link dispatch'

  const selectedDocument = documents.find((row) => row.id === selectedDocumentId) ?? null
  const selectedMovement = movements.find((row) => row.id === selectedMovementId) ?? null
  const remaining = selectedDocument?.remainingQuantity ?? 0
  const maxQuantity = selectedMovement
    ? Math.min(selectedMovement.bags, remaining)
    : remaining
  const issue = selectedMovement ? quantityIssue(quantity, maxQuantity) : null
  const parsedQuantity = Number(quantity)
  const postAmount =
    selectedDocument && selectedMovement && !issue
      ? parsedQuantity * matchingRate(selectedDocument, selectedMovement)
      : 0

  const pickDocument = !documentId
  const pickMovement = !movementId

  const canConfirm = Boolean(selectedDocument && selectedMovement && issue === null)

  return (
    <Sheet open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className={cn(
          'gap-0 overflow-hidden p-0',
          isMobile
            ? 'max-h-[92dvh] rounded-t-3xl'
            : 'w-full sm:max-w-md',
        )}
      >
        {isMobile ? (
          <div
            aria-hidden
            className="bg-muted-foreground/30 mx-auto mt-2 h-1 w-10 shrink-0 rounded-full"
          />
        ) : null}
        <SheetHeader className="border-border shrink-0 border-b px-5 py-4 pr-14">
          <SheetTitle>
            {kind === 'purchase' ? 'Link receiving pass' : 'Link trading dispatch'}
          </SheetTitle>
          <SheetDescription>
            Same party, variety, and bag size. Confirm the bags, then link.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          <div className="grid gap-5">
            {pickDocument ? (
              <section className="grid gap-2">
                <h2 className="text-sm font-medium">Choose a {documentNoun.toLowerCase()}</h2>
                {documents.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No open {documentNoun.toLowerCase()} matches this {stockLabel.toLowerCase()}.
                  </p>
                ) : (
                  documents.map((document) => {
                    const selected = document.id === selectedDocumentId
                    return (
                      <button
                        key={document.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedDocumentId(document.id)
                          if (selectedMovement) {
                            setQuantity(
                              defaultQuantity(
                                selectedMovement.bags,
                                document.remainingQuantity ?? 0,
                              ),
                            )
                          }
                        }}
                        className={cn(
                          'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-3 text-left transition-colors',
                          selected ? 'border-primary/40 bg-primary/5' : 'hover:bg-muted/60',
                        )}
                      >
                        <div className="grid gap-0.5">
                          <p className="font-mono font-medium">
                            {documentNoun} #{document.documentNumber}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {productText(document)} · {formatBags(document.remainingQuantity ?? 0)}{' '}
                            still to link
                          </p>
                        </div>
                      </button>
                    )
                  })
                )}
              </section>
            ) : selectedDocument ? (
              <p className="text-muted-foreground text-sm">
                {documentNoun} #{selectedDocument.documentNumber} · {productText(selectedDocument)} ·{' '}
                {formatBags(remaining)} still to link
              </p>
            ) : null}

            {pickMovement ? (
              <section className="grid gap-2">
                <h2 className="text-sm font-medium">Choose a {stockLabel.toLowerCase()}</h2>
                {movements.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No matching {stockLabel.toLowerCase()} is ready to link.
                  </p>
                ) : (
                  movements.map((movement) => {
                    const selected = movement.id === selectedMovementId
                    return (
                      <button
                        key={movement.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedMovementId(movement.id)
                          if (selectedDocument) {
                            setQuantity(
                              defaultQuantity(
                                movement.bags,
                                selectedDocument.remainingQuantity ?? 0,
                              ),
                            )
                          }
                        }}
                        className={cn(
                          'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-3 text-left transition-colors',
                          selected ? 'border-primary/40 bg-primary/5' : 'hover:bg-muted/60',
                        )}
                      >
                        <div className="grid gap-0.5">
                          <p className="font-mono font-medium">
                            {stockLabel} #{movement.number}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {formatDateKey(movement.entryDate)} · {movement.variety} · {movement.size}
                          </p>
                        </div>
                        <p className="tabular-nums font-medium">{formatBags(movement.bags)}</p>
                      </button>
                    )
                  })
                )}
              </section>
            ) : selectedMovement ? (
              <p className="text-sm">
                {stockLabel} #{selectedMovement.number} · {formatBags(selectedMovement.bags)} ·{' '}
                {selectedMovement.variety} · {selectedMovement.size}
              </p>
            ) : null}

            {selectedDocument && selectedMovement ? (
              <div className="grid gap-3 rounded-2xl border p-4">
                <Field>
                  <FieldLabel htmlFor="profile-link-qty">Bags to link</FieldLabel>
                  <Input
                    id="profile-link-qty"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                  />
                </Field>
                <p className="text-muted-foreground text-sm">
                  {issue
                    ? issue
                    : `Posts ${formatAmount(postAmount)} for ${formatBags(parsedQuantity)}.`}
                </p>
              </div>
            ) : null}
          </div>
        </div>
        <SheetFooter className="border-border bg-popover shrink-0 gap-2 border-t px-5 py-4">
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
            disabled={pending || !canConfirm}
            onClick={() => {
              if (!selectedDocument || !selectedMovement || issue) return
              onConfirm(selectedDocument.id, selectedMovement.id, Number(quantity))
            }}
          >
            {actionLabel}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
