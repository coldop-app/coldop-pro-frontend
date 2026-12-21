import { useMemo, useState } from 'react'
import { getRouteApi, useNavigate, type ErrorComponentProps } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { BookUser } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'

import { HistoryBackButton } from '@/components/layout/history-back-button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import {
  createPurchaseLink,
  createSaleLink,
  deletePurchaseLink,
  deleteSaleLink,
  deleteTradingLedger,
  updatePurchaseLink,
  updateSaleLink,
} from '@/features/trading/api.ts'
import {
  useCompanyDispatches,
  useCompanyReceives,
  usePurchaseLinks,
  usePurchases,
  useSaleLinks,
  useSales,
  useTradingLedgers,
} from '@/features/trading/hooks.ts'
import { LedgerFormDialog } from '@/features/trading/ledger-form.tsx'
import { TradingLedgerProfileHeader } from '@/features/trading/ledger-profile-header.tsx'
import { TradingLedgerProfileSkeleton } from '@/features/trading/ledger-profile-skeleton.tsx'
import {
  buildPartyTradeSummary,
  buildPurchaseStockMatrix,
  buildSaleStockMatrix,
  defaultLedgerTab,
} from '@/features/trading/ledger-profile-summary.ts'
import { LinkSheet, type LinkSheetState } from '@/features/trading/link-sheet.tsx'
import {
  dispatchMatchesBooking,
  dispatchMovement,
  isLinkableBooking,
  isLinkablePurchase,
  postedDispatchesForLinking,
  postedReceivesForLinking,
  receiveMatchesPurchase,
  receiveMovement,
  remainingToReceive,
  remainingToSend,
  type LinkKind,
} from '@/features/trading/linking.ts'
import { PartyLinkList } from '@/features/trading/party-link-list.tsx'
import { refreshTradingPartyData } from '@/features/trading/refresh-party.ts'
import { TradingStockSummary } from '@/features/trading/trading-stock-summary.tsx'
import {
  ConfirmDialog,
  TextPromptDialog,
  tradingErrorMessage,
} from '@/features/trading/ui.tsx'
import { ApiError } from '@/lib/api/client'
import { indicatorSpring } from '@/lib/motion'

const routeApi = getRouteApi('/_authenticated/trading/ledgers_/$id')

const PURCHASE_METRICS = [
  { key: 'purchased' as const, label: 'Purchased' },
  { key: 'received' as const, label: 'Received' },
  { key: 'yetToReceive' as const, label: 'Yet to receive' },
]

const SALE_METRICS = [
  { key: 'booked' as const, label: 'Booked' },
  { key: 'dispatched' as const, label: 'Dispatched' },
  { key: 'yetToDispatch' as const, label: 'Yet to dispatch' },
]

function listErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.message) return error.message
  if (error instanceof Error) return error.message
  return null
}

export function TradingLedgerProfilePage() {
  const { id } = routeApi.useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const ledgers = useTradingLedgers()
  const purchasesQuery = usePurchases()
  const salesQuery = useSales()
  const receivesQuery = useCompanyReceives()
  const dispatchesQuery = useCompanyDispatches()
  const purchaseLinksQuery = usePurchaseLinks()
  const saleLinksQuery = useSaleLinks()

  const ledger = (ledgers.data ?? []).find((row) => row.id === id) ?? null

  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [tab, setTab] = useState<LinkKind | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [linkSheet, setLinkSheet] = useState<LinkSheetState | null>(null)
  const [qtyDialog, setQtyDialog] = useState<{
    kind: LinkKind
    id: string
    quantity: string
  } | null>(null)
  const [unlinkTarget, setUnlinkTarget] = useState<{
    kind: LinkKind
    id: string
  } | null>(null)

  const purchases = useMemo(
    () =>
      (purchasesQuery.data ?? [])
        .filter((row) => row.tradingLedgerId === id)
        .sort((left, right) => right.documentNumber - left.documentNumber),
    [id, purchasesQuery.data],
  )
  const sales = useMemo(
    () =>
      (salesQuery.data ?? [])
        .filter((row) => row.tradingLedgerId === id)
        .sort((left, right) => right.documentNumber - left.documentNumber),
    [id, salesQuery.data],
  )
  const postedReceives = useMemo(
    () =>
      postedReceivesForLinking(receivesQuery.data ?? []).filter(
        (row) => row.tradingLedgerId === id,
      ),
    [id, receivesQuery.data],
  )
  const postedDispatches = useMemo(
    () =>
      postedDispatchesForLinking(dispatchesQuery.data ?? []).filter(
        (row) => row.tradingLedgerId === id,
      ),
    [dispatchesQuery.data, id],
  )

  const purchaseLinksByPurchase = useMemo(() => {
    const grouped = new Map<string, typeof purchaseLinksQuery.data>()
    for (const link of purchaseLinksQuery.data ?? []) {
      const current = grouped.get(link.purchaseId) ?? []
      current.push(link)
      grouped.set(link.purchaseId, current)
    }
    return grouped
  }, [purchaseLinksQuery.data])
  const saleLinksBySale = useMemo(() => {
    const grouped = new Map<string, typeof saleLinksQuery.data>()
    for (const link of saleLinksQuery.data ?? []) {
      const current = grouped.get(link.saleId) ?? []
      current.push(link)
      grouped.set(link.saleId, current)
    }
    return grouped
  }, [saleLinksQuery.data])

  const receiveById = useMemo(
    () => new Map((receivesQuery.data ?? []).map((row) => [row.id, row])),
    [receivesQuery.data],
  )
  const dispatchById = useMemo(
    () => new Map((dispatchesQuery.data ?? []).map((row) => [row.id, row])),
    [dispatchesQuery.data],
  )

  const openPurchases = purchases.filter(
    (row) => isLinkablePurchase(row) && (row.remainingQuantity ?? 0) > 0,
  )
  const openBookings = sales.filter(
    (row) => isLinkableBooking(row) && (row.remainingQuantity ?? 0) > 0,
  )
  const unlinkedReceives = postedReceives.filter((row) => !row.linkedPurchaseId)
  const unlinkedDispatches = postedDispatches.filter((row) => !row.linkedSaleId)

  const remainingReceive = remainingToReceive(purchasesQuery.data ?? [], id)
  const remainingSend = remainingToSend(salesQuery.data ?? [], id)

  const loadingLists =
    purchasesQuery.isPending ||
    salesQuery.isPending ||
    receivesQuery.isPending ||
    dispatchesQuery.isPending ||
    purchaseLinksQuery.isPending ||
    saleLinksQuery.isPending

  const summary = useMemo(
    () =>
      buildPartyTradeSummary(
        id,
        purchasesQuery.data ?? [],
        salesQuery.data ?? [],
      ),
    [id, purchasesQuery.data, salesQuery.data],
  )

  const purchaseMatrices = useMemo(
    () => ({
      purchased: buildPurchaseStockMatrix(
        id,
        'purchased',
        purchasesQuery.data ?? [],
        receivesQuery.data ?? [],
      ),
      received: buildPurchaseStockMatrix(
        id,
        'received',
        purchasesQuery.data ?? [],
        receivesQuery.data ?? [],
      ),
      yetToReceive: buildPurchaseStockMatrix(
        id,
        'yetToReceive',
        purchasesQuery.data ?? [],
        receivesQuery.data ?? [],
      ),
    }),
    [id, purchasesQuery.data, receivesQuery.data],
  )

  const saleMatrices = useMemo(
    () => ({
      booked: buildSaleStockMatrix(
        id,
        'booked',
        salesQuery.data ?? [],
        dispatchesQuery.data ?? [],
      ),
      dispatched: buildSaleStockMatrix(
        id,
        'dispatched',
        salesQuery.data ?? [],
        dispatchesQuery.data ?? [],
      ),
      yetToDispatch: buildSaleStockMatrix(
        id,
        'yetToDispatch',
        salesQuery.data ?? [],
        dispatchesQuery.data ?? [],
      ),
    }),
    [dispatchesQuery.data, id, salesQuery.data],
  )

  const activeTab = tab ?? defaultLedgerTab(remainingReceive, remainingSend)

  const purchaseError =
    listErrorMessage(purchasesQuery.error) ?? listErrorMessage(receivesQuery.error)
  const saleError =
    listErrorMessage(salesQuery.error) ?? listErrorMessage(dispatchesQuery.error)

  const sheetDocuments = useMemo(() => {
    if (!linkSheet) return []
    if (linkSheet.kind === 'purchase') {
      if (linkSheet.documentId) {
        return openPurchases.filter((row) => row.id === linkSheet.documentId)
      }
      if (linkSheet.movementId) {
        const receive = postedReceives.find((row) => row.id === linkSheet.movementId)
        if (!receive) return []
        return openPurchases.filter((purchase) => receiveMatchesPurchase(receive, purchase))
      }
      return openPurchases
    }
    if (linkSheet.documentId) {
      return openBookings.filter((row) => row.id === linkSheet.documentId)
    }
    if (linkSheet.movementId) {
      const dispatch = postedDispatches.find((row) => row.id === linkSheet.movementId)
      if (!dispatch) return []
      return openBookings.filter((booking) => dispatchMatchesBooking(dispatch, booking))
    }
    return openBookings
  }, [linkSheet, openBookings, openPurchases, postedDispatches, postedReceives])

  const sheetMovements = useMemo(() => {
    if (!linkSheet) return []
    if (linkSheet.kind === 'purchase') {
      if (linkSheet.movementId) {
        const receive = postedReceives.find((row) => row.id === linkSheet.movementId)
        return receive ? [receiveMovement(receive)] : []
      }
      if (linkSheet.documentId) {
        const purchase = purchases.find((row) => row.id === linkSheet.documentId)
        if (!purchase) return []
        return unlinkedReceives
          .filter((receive) => receiveMatchesPurchase(receive, purchase))
          .map(receiveMovement)
      }
      return unlinkedReceives.map(receiveMovement)
    }
    if (linkSheet.movementId) {
      const dispatch = postedDispatches.find((row) => row.id === linkSheet.movementId)
      return dispatch ? [dispatchMovement(dispatch)] : []
    }
    if (linkSheet.documentId) {
      const booking = sales.find((row) => row.id === linkSheet.documentId)
      if (!booking) return []
      return unlinkedDispatches
        .filter((dispatch) => dispatchMatchesBooking(dispatch, booking))
        .map(dispatchMovement)
    }
    return unlinkedDispatches.map(dispatchMovement)
  }, [
    linkSheet,
    postedDispatches,
    postedReceives,
    purchases,
    sales,
    unlinkedDispatches,
    unlinkedReceives,
  ])

  async function refresh() {
    await refreshTradingPartyData(queryClient)
  }

  if (ledgers.isPending) {
    return <TradingLedgerProfileSkeleton />
  }

  if (!ledger) {
    return <TradingLedgerProfileNotFound />
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:gap-6">
      <HistoryBackButton fallbackTo="/trading/ledgers" alwaysFallback />

      <TradingLedgerProfileHeader
        ledger={ledger}
        summary={loadingLists ? undefined : summary}
        summaryPending={loadingLists}
        onEdit={() => setFormOpen(true)}
        onDelete={() => setDeleteOpen(true)}
      />

      {loadingLists ? (
        <div className="grid gap-3">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : (
        <MotionConfig reducedMotion="user">
          <Tabs
            value={activeTab}
            onValueChange={(value) => {
              setTab(value as LinkKind)
              setExpandedId(null)
            }}
            className="gap-4"
          >
            <TabsList className="bg-muted h-11 w-full gap-0 rounded-full p-1 shadow-none group-data-horizontal/tabs:h-11">
              {(
                [
                  {
                    value: 'purchase' as const,
                    label: 'Purchase',
                    count: remainingReceive,
                  },
                  {
                    value: 'sale' as const,
                    label: 'Sale',
                    count: remainingSend,
                  },
                ] as const
              ).map(({ value, label, count }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="text-muted-foreground data-active:text-foreground relative h-9 flex-1 rounded-full px-1.5 text-sm font-medium whitespace-nowrap shadow-none transition-colors data-active:bg-transparent data-active:font-semibold data-active:shadow-none dark:data-active:bg-transparent"
                >
                  {activeTab === value ? (
                    <motion.span
                      layoutId="ledger-profile-tab-pill"
                      className="bg-background absolute inset-0 rounded-full shadow-sm"
                      transition={indicatorSpring}
                    />
                  ) : null}
                  <span className="relative z-10 truncate">
                    {label}
                    {count > 0 ? ` · ${count}` : ''}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="purchase" className="grid gap-4">
              <TradingStockSummary
                title="Stock summary"
                description="Bags purchased, received, and still to receive by variety and size."
                metrics={PURCHASE_METRICS}
                matrices={purchaseMatrices}
                pending={false}
                errorMessage={purchaseError}
                onRetry={() => {
                  void purchasesQuery.refetch()
                  void receivesQuery.refetch()
                }}
              />
              <PartyLinkList
                register="purchase"
                documents={purchases}
                expandedId={expandedId}
                onToggle={setExpandedId}
                linksFor={(document) =>
                  (purchaseLinksByPurchase.get(document.id) ?? []).map((link) => {
                    const receive = receiveById.get(link.receivingGatePassId)
                    return {
                      id: link.id,
                      stockId: link.receivingGatePassId,
                      label: receive
                        ? `Pass #${receive.gatePassNumber}`
                        : 'Linked receiving pass',
                      detail: receive
                        ? `${receive.varietyName} · ${(receive.sizeLabels ?? []).join(', ') || '—'}`
                        : 'Linked stock movement',
                      quantity: link.quantity,
                      amount: link.amount,
                    }
                  })
                }
                matchesFor={(document) =>
                  unlinkedReceives
                    .filter((receive) => receiveMatchesPurchase(receive, document))
                    .map(receiveMovement)
                }
                canLink={(document) =>
                  isLinkablePurchase(document) && (document.remainingQuantity ?? 0) > 0
                }
                onLink={(document, movement) =>
                  setLinkSheet({
                    kind: 'purchase',
                    documentId: document.id,
                    movementId: movement.id,
                  })
                }
                onChangeQuantity={(stockId, quantity) =>
                  setQtyDialog({
                    kind: 'purchase',
                    id: stockId,
                    quantity: String(quantity),
                  })
                }
                onUnlink={(stockId) => setUnlinkTarget({ kind: 'purchase', id: stockId })}
                waiting={unlinkedReceives
                  .filter(
                    (receive) =>
                      !openPurchases.some((purchase) =>
                        receiveMatchesPurchase(receive, purchase),
                      ),
                  )
                  .map(receiveMovement)}
                emptyTitle="No purchases yet"
              />
            </TabsContent>

            <TabsContent value="sale" className="grid gap-4">
              <TradingStockSummary
                title="Stock summary"
                description="Bags booked, dispatched, and still to dispatch by variety and size."
                metrics={SALE_METRICS}
                matrices={saleMatrices}
                pending={false}
                errorMessage={saleError}
                onRetry={() => {
                  void salesQuery.refetch()
                  void dispatchesQuery.refetch()
                }}
              />
              <PartyLinkList
                register="sale"
                documents={sales}
                expandedId={expandedId}
                onToggle={setExpandedId}
                linksFor={(document) =>
                  (saleLinksBySale.get(document.id) ?? []).map((link) => {
                    const dispatch = dispatchById.get(link.shedDispatchId)
                    return {
                      id: link.id,
                      stockId: link.shedDispatchId,
                      label: dispatch
                        ? `Dispatch #${dispatch.dispatchNumber}`
                        : 'Linked dispatch',
                      detail: dispatch
                        ? `${(dispatch.varietyNames ?? []).join(', ') || '—'} · ${(dispatch.sizeLabels ?? []).join(', ') || '—'}`
                        : 'Linked stock movement',
                      quantity: link.quantity,
                      amount: link.amount,
                    }
                  })
                }
                matchesFor={(document) =>
                  unlinkedDispatches
                    .filter((dispatch) => dispatchMatchesBooking(dispatch, document))
                    .map(dispatchMovement)
                }
                canLink={(document) =>
                  isLinkableBooking(document) && (document.remainingQuantity ?? 0) > 0
                }
                onLink={(document, movement) =>
                  setLinkSheet({
                    kind: 'sale',
                    documentId: document.id,
                    movementId: movement.id,
                  })
                }
                onChangeQuantity={(stockId, quantity) =>
                  setQtyDialog({
                    kind: 'sale',
                    id: stockId,
                    quantity: String(quantity),
                  })
                }
                onUnlink={(stockId) => setUnlinkTarget({ kind: 'sale', id: stockId })}
                waiting={unlinkedDispatches
                  .filter(
                    (dispatch) =>
                      !openBookings.some((booking) =>
                        dispatchMatchesBooking(dispatch, booking),
                      ),
                  )
                  .map(dispatchMovement)}
                emptyTitle="No sales yet"
              />
            </TabsContent>
          </Tabs>
        </MotionConfig>
      )}

      {formOpen ? (
        <LedgerFormDialog
          key={ledger.id}
          open={formOpen}
          ledger={ledger}
          onOpenChange={setFormOpen}
          onSaved={() => {
            void refresh()
          }}
        />
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete trading ledger"
        description="This removes the ledger and every associated purchase, sale, link, and company voucher."
        confirmLabel="Delete ledger"
        destructive
        pending={pending}
        onOpenChange={(open) => {
          if (!open) setDeleteOpen(false)
        }}
        onConfirm={() => {
          setPending(true)
          void deleteTradingLedger(ledger.id)
            .then(() => refresh())
            .then(() => navigate({ to: '/trading/ledgers' }))
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not delete ledger'),
              })
            })
            .finally(() => setPending(false))
        }}
      />

      {linkSheet ? (
        <LinkSheet
          key={`${linkSheet.kind}:${linkSheet.documentId ?? ''}:${linkSheet.movementId ?? ''}`}
          open
          kind={linkSheet.kind}
          documents={sheetDocuments}
          movements={sheetMovements}
          documentId={linkSheet.documentId}
          movementId={linkSheet.movementId}
          pending={pending}
          onOpenChange={(open) => {
            if (!open) setLinkSheet(null)
          }}
          onConfirm={(documentId, movementId, quantity) => {
            setPending(true)
            const request =
              linkSheet.kind === 'purchase'
                ? createPurchaseLink({
                    purchaseId: documentId,
                    receivingGatePassId: movementId,
                    quantity,
                  })
                : createSaleLink({
                    saleId: documentId,
                    shedDispatchId: movementId,
                    quantity,
                  })
            void request
              .then(() => refresh())
              .then(() => {
                setLinkSheet(null)
                toast.add({ type: 'success', title: 'Linked' })
              })
              .catch((error: unknown) => {
                toast.add({
                  type: 'error',
                  title: tradingErrorMessage(error, 'Could not link'),
                })
              })
              .finally(() => setPending(false))
          }}
        />
      ) : null}

      <TextPromptDialog
        open={qtyDialog !== null}
        title="Change linked quantity"
        description="The posted voucher follows the new linked quantity."
        label="Linked quantity"
        value={qtyDialog?.quantity ?? ''}
        onValueChange={(value) =>
          setQtyDialog((current) => (current ? { ...current, quantity: value } : current))
        }
        confirmLabel="Update quantity"
        pending={pending}
        onOpenChange={(open) => {
          if (!open) setQtyDialog(null)
        }}
        onConfirm={() => {
          if (!qtyDialog) return
          setPending(true)
          const request =
            qtyDialog.kind === 'purchase'
              ? updatePurchaseLink(qtyDialog.id, Number(qtyDialog.quantity))
              : updateSaleLink(qtyDialog.id, Number(qtyDialog.quantity))
          void request
            .then(() => refresh())
            .then(() => setQtyDialog(null))
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not change link'),
              })
            })
            .finally(() => setPending(false))
        }}
      />

      <ConfirmDialog
        open={unlinkTarget !== null}
        title="Remove link"
        description="Unlinking cancels the posted amount for this link."
        confirmLabel="Unlink"
        destructive
        pending={pending}
        onOpenChange={(open) => {
          if (!open) setUnlinkTarget(null)
        }}
        onConfirm={() => {
          if (!unlinkTarget) return
          setPending(true)
          const request =
            unlinkTarget.kind === 'purchase'
              ? deletePurchaseLink(unlinkTarget.id)
              : deleteSaleLink(unlinkTarget.id)
          void request
            .then(() => refresh())
            .then(() => setUnlinkTarget(null))
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not unlink'),
              })
            })
            .finally(() => setPending(false))
        }}
      />
    </div>
  )
}

export function TradingLedgerProfileRouteError({ error }: ErrorComponentProps) {
  const message =
    error instanceof ApiError && error.message
      ? error.message
      : error instanceof Error
        ? error.message
        : 'Could not load this trading ledger.'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <HistoryBackButton fallbackTo="/trading/ledgers" alwaysFallback />
      <div className="border-border/60 rounded-xl border border-dashed px-4 py-10 text-center">
        <p role="alert" className="text-destructive text-sm">
          {message}
        </p>
      </div>
    </div>
  )
}

export function TradingLedgerProfileNotFound() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <HistoryBackButton fallbackTo="/trading/ledgers" alwaysFallback />
      <div className="border-border/60 rounded-xl border border-dashed px-4 py-10 text-center">
        <BookUser className="text-muted-foreground mx-auto mb-3 size-6" />
        <p className="text-sm font-medium">Trading ledger not found</p>
        <p className="text-muted-foreground mt-1 text-sm">
          This party may have been removed or you do not have access.
        </p>
      </div>
    </div>
  )
}
