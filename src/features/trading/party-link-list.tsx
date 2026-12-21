import { ChevronDown } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatAmount } from '@/features/finances/shared/format-currency'
import type { TradingDocument } from '@/features/trading/api.ts'
import {
  formatBags,
  linkStatus,
  productText,
  sortDocuments,
  type LinkKind,
  type StockMovement,
} from '@/features/trading/linking.ts'
import { TradingEmpty } from '@/features/trading/list-chrome.tsx'
import { cn } from '@/lib/utils'

export type PartyLinkedStock = {
  id: string
  stockId: string
  label: string
  detail: string
  quantity: number
  amount: string
}

function kindLabel(kind: string, register: LinkKind) {
  if (register === 'purchase') {
    return kind === 'direct' ? 'Direct purchase' : 'Purchase entry'
  }
  return kind === 'direct' ? 'Direct sale' : 'Booking'
}

function DocumentHeading({
  document,
  register,
  status,
  linked,
  remaining,
}: {
  document: TradingDocument
  register: LinkKind
  status: ReturnType<typeof linkStatus> | null
  linked: number
  remaining: number
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-mono font-medium">#{document.documentNumber}</p>
        <Badge variant="outline">{kindLabel(document.kind, register)}</Badge>
        {document.status === 'voided' ? (
          <Badge variant="destructive">Voided</Badge>
        ) : status ? (
          <Badge variant={status.variant}>{status.label}</Badge>
        ) : (
          <Badge variant="secondary">Posted</Badge>
        )}
      </div>
      <p className="text-muted-foreground mt-1 text-xs">
        {formatDateKey(document.entryDate)} · {productText(document)} ·{' '}
        {formatBags(document.totalQuantity)}
      </p>
      {document.kind !== 'direct' && document.status === 'posted' ? (
        <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
          {progressText(register, linked, document.totalQuantity, remaining)}
        </p>
      ) : null}
    </>
  )
}

function progressText(
  register: LinkKind,
  linked: number,
  total: number,
  remaining: number,
) {
  const done = register === 'purchase' ? 'received' : 'dispatched'
  const waiting = register === 'purchase' ? 'still to receive' : 'still to dispatch'
  return `${linked.toLocaleString('en-IN')} of ${formatBags(total)} ${done} · ${formatBags(remaining)} ${waiting}`
}

export function PartyLinkList({
  register,
  documents,
  expandedId,
  onToggle,
  linksFor,
  matchesFor,
  canLink,
  onLink,
  onChangeQuantity,
  onUnlink,
  waiting,
  emptyTitle,
}: {
  register: LinkKind
  documents: TradingDocument[]
  expandedId: string | null
  onToggle: (id: string | null) => void
  linksFor: (document: TradingDocument) => PartyLinkedStock[]
  matchesFor: (document: TradingDocument) => StockMovement[]
  canLink: (document: TradingDocument) => boolean
  onLink: (document: TradingDocument, movement: StockMovement) => void
  onChangeQuantity: (stockId: string, quantity: number) => void
  onUnlink: (stockId: string) => void
  waiting: StockMovement[]
  emptyTitle: string
}) {
  const stockNoun = register === 'purchase' ? 'Receiving pass' : 'Dispatch'
  const stockNounPlural = register === 'purchase' ? 'receiving passes' : 'dispatches'
  const waitingTitle =
    register === 'purchase'
      ? 'Waiting for a matching purchase'
      : 'Waiting for a matching booking'
  const rows = sortDocuments(documents)

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="font-heading text-base font-semibold">
          {register === 'purchase' ? 'Purchases' : 'Sales'}
        </h2>
        <p className="text-muted-foreground text-sm">
          {register === 'purchase'
            ? 'Open a purchase to link the receiving passes that match it.'
            : 'Open a booking to link the dispatches that match it.'}
        </p>
      </div>

      {rows.length === 0 ? (
        <TradingEmpty
          title={emptyTitle}
          description="Documents for this party show up here."
        />
      ) : (
        <div className="divide-y rounded-2xl border">
          {rows.map((document) => {
            const linked = document.linkedQuantity ?? 0
            const remaining = document.remainingQuantity ?? 0
            const open = canLink(document)
            const status =
              document.kind !== 'direct' && document.status === 'posted'
                ? linkStatus(linked, remaining)
                : null
            const expanded = open || expandedId === document.id
            const links = linksFor(document)
            const matches = open ? matchesFor(document) : []

            return (
              <div key={document.id} className="px-3 py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  {open ? (
                    <div className="min-w-0 flex-1">
                      <DocumentHeading
                        document={document}
                        register={register}
                        status={status}
                        linked={linked}
                        remaining={remaining}
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => onToggle(expanded ? null : document.id)}
                    >
                      <DocumentHeading
                        document={document}
                        register={register}
                        status={status}
                        linked={linked}
                        remaining={remaining}
                      />
                    </button>
                  )}
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium tabular-nums">
                      {formatAmount(Number(document.totalAmount))}
                    </p>
                    {open ? null : (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-expanded={expanded}
                        aria-label={expanded ? 'Hide linked stock' : 'Show linked stock'}
                        onClick={() => onToggle(expanded ? null : document.id)}
                      >
                        <ChevronDown
                          className={cn('transition-transform', expanded && 'rotate-180')}
                        />
                      </Button>
                    )}
                  </div>
                </div>

                {expanded ? (
                  <div className="mt-3 grid gap-3">
                    {document.kind === 'direct' ? (
                      <p className="text-muted-foreground text-sm">
                        Direct documents post a voucher immediately and do not need linking.
                      </p>
                    ) : (
                      <>
                        <div className="grid gap-2">
                          <p className="text-sm font-medium">Linked {stockNounPlural}</p>
                          {links.length === 0 ? (
                            <p className="text-muted-foreground text-sm">
                              No {stockNounPlural} linked yet.
                            </p>
                          ) : (
                            links.map((link) => (
                              <div
                                key={link.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-3"
                              >
                                <div>
                                  <p className="font-mono text-sm font-medium">{link.label}</p>
                                  <p className="text-muted-foreground text-xs">{link.detail}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="text-right">
                                    <p className="text-sm font-medium tabular-nums">
                                      {formatBags(link.quantity)}
                                    </p>
                                    <p className="text-muted-foreground text-xs tabular-nums">
                                      {formatAmount(Number(link.amount))}
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      onChangeQuantity(link.stockId, link.quantity)
                                    }
                                  >
                                    Change quantity
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onUnlink(link.stockId)}
                                  >
                                    Unlink
                                  </Button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>

                        {open ? (
                          <div className="grid gap-2">
                            <p className="text-sm font-medium">
                              Matching {stockNounPlural}
                            </p>
                            {matches.length === 0 ? (
                              <p className="text-muted-foreground text-sm">
                                No matching {stockNounPlural} are ready to link.
                              </p>
                            ) : (
                              matches.map((movement) => (
                                <div
                                  key={movement.id}
                                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-3"
                                >
                                  <div>
                                    <p className="font-mono text-sm font-medium">
                                      {stockNoun} #{movement.number}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                      {formatDateKey(movement.entryDate)} · {movement.variety}{' '}
                                      · {movement.size}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <p className="text-sm font-medium tabular-nums">
                                      {formatBags(movement.bags)}
                                    </p>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => onLink(document, movement)}
                                    >
                                      Link
                                    </Button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}

      {waiting.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{waitingTitle}</h3>
          <div className="divide-y rounded-2xl border">
            {waiting.map((movement) => (
              <div
                key={movement.id}
                className="flex flex-wrap items-center justify-between gap-3 px-3 py-3"
              >
                <div>
                  <p className="font-mono text-sm font-medium">
                    {stockNoun} #{movement.number}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatDateKey(movement.entryDate)} · {movement.variety} · {movement.size}
                  </p>
                </div>
                <p className="text-sm font-medium tabular-nums">{formatBags(movement.bags)}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
