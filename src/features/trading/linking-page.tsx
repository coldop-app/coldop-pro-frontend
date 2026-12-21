import { useMemo, useState } from 'react'
import { Link2 } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'

import { PageContent } from '@/components/layout/page-content'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/components/ui/toast'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatAmount } from '@/features/finances/shared/format-currency'
import {
  getCellClassName,
  getHeadClassName,
  TABLE_GRID_CLASS,
  type TableColumnMeta,
} from '@/features/finances/components/table-styles'
import {
  createPurchaseLink,
  createSaleLink,
  deletePurchaseLink,
  deleteSaleLink,
  updatePurchaseLink,
  updateSaleLink,
  type PurchaseLink,
  type SaleLink,
  type TradingDocument,
} from '@/features/trading/api.ts'
import {
  useCompanyDispatches,
  useCompanyReceives,
  usePurchaseLinks,
  usePurchases,
  useSaleLinks,
  useSales,
} from '@/features/trading/hooks.ts'
import {
  TRADING_TABLE_SHELL,
  TradingCountStrip,
  TradingEmpty,
} from '@/features/trading/list-chrome.tsx'
import {
  defaultQuantity,
  dispatchMatchesBooking,
  dispatchMovement,
  formatBags,
  groupByParty,
  linkStatus,
  matchingRate,
  postedDispatchesForLinking,
  postedReceivesForLinking,
  productLabel,
  quantityIssue,
  receiveMatchesPurchase,
  receiveMovement,
  resolveDraft,
  sortDocuments,
  type LinkDraft,
  type LinkKind,
  type StockMovement,
} from '@/features/trading/linking.ts'
import {
  ConfirmDialog,
  TextPromptDialog,
  tradingErrorMessage,
} from '@/features/trading/ui.tsx'
import { indicatorSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

const QUEUE_META = {
  number: { compact: true, mono: true } satisfies TableColumnMeta,
  party: { wrap: true } satisfies TableColumnMeta,
  product: { wrap: true } satisfies TableColumnMeta,
  remaining: { align: 'right', numeric: true } satisfies TableColumnMeta,
  status: { compact: true } satisfies TableColumnMeta,
}

const MOVE_META = {
  number: { compact: true, mono: true } satisfies TableColumnMeta,
  party: { wrap: true } satisfies TableColumnMeta,
  product: { wrap: true } satisfies TableColumnMeta,
  bags: { align: 'right', numeric: true } satisfies TableColumnMeta,
  status: { compact: true } satisfies TableColumnMeta,
}

function DocumentQueue({
  documents,
  selectedId,
  noun,
  onSelect,
}: {
  documents: TradingDocument[]
  selectedId: string | null
  noun: string
  onSelect: (id: string) => void
}) {
  const groups = groupByParty(documents)

  return (
    <div className="flex flex-col gap-3">
      {groups.map(([party, rows]) => (
        <section key={party} className="flex flex-col gap-2">
          <h2 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
            {party}
          </h2>
          <div className="flex flex-col gap-2 md:hidden">
            {rows.map((document) => {
              const product = productLabel(document)
              const remaining = document.remainingQuantity ?? 0
              const linked = document.linkedQuantity ?? 0
              const status = linkStatus(linked, remaining)
              const selected = document.id === selectedId
              return (
                <button
                  key={document.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(document.id)}
                  className={cn(
                    'border-border bg-card grid gap-1 rounded-2xl border p-3.5 text-left',
                    selected && 'border-primary/40 bg-primary/5',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono font-medium">
                      {noun} #{document.documentNumber}
                    </p>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {product.variety} · {product.size}
                  </p>
                  <p className="tabular-nums text-sm font-medium">
                    {formatBags(remaining)} still to link
                  </p>
                </button>
              )
            })}
          </div>
          <div className={cn(TRADING_TABLE_SHELL, 'hidden md:block')}>
            <Table className={TABLE_GRID_CLASS}>
              <TableHeader>
                <TableRow className="border-0">
                  <TableHead className={getHeadClassName(QUEUE_META.number, false)}>No.</TableHead>
                  <TableHead className={getHeadClassName(QUEUE_META.product, false)}>
                    Product
                  </TableHead>
                  <TableHead className={getHeadClassName(QUEUE_META.remaining, false)}>
                    Remaining
                  </TableHead>
                  <TableHead className={getHeadClassName(QUEUE_META.status, false)}>
                    Status
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="[&_tr:last-child]:border-0">
                {rows.map((document) => {
                  const product = productLabel(document)
                  const remaining = document.remainingQuantity ?? 0
                  const linked = document.linkedQuantity ?? 0
                  const status = linkStatus(linked, remaining)
                  const selected = document.id === selectedId
                  return (
                    <TableRow
                      key={document.id}
                      className={cn(
                        'even:bg-muted/20 hover:bg-muted/40 cursor-pointer border-0',
                        selected && 'bg-primary/5',
                      )}
                      onClick={() => onSelect(document.id)}
                    >
                      <TableCell className={getCellClassName(QUEUE_META.number)}>
                        #{document.documentNumber}
                      </TableCell>
                      <TableCell className={getCellClassName(QUEUE_META.product)}>
                        {product.variety} · {product.size}
                      </TableCell>
                      <TableCell className={getCellClassName(QUEUE_META.remaining)}>
                        {remaining.toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell className={getCellClassName(QUEUE_META.status)}>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}
    </div>
  )
}

function SelectedDocumentCard({
  document,
  documentNoun,
  stockLabel,
  linkedTitle,
  matchTitle,
  matchHint,
  emptyMatchTitle,
  emptyMatchDescription,
  actionLabel,
  matches,
  linkedRows,
  draft,
  pending,
  onDraftChange,
  onLink,
  onChangeQuantity,
  onUnlink,
}: {
  document: TradingDocument
  documentNoun: string
  stockLabel: string
  linkedTitle: string
  matchTitle: string
  matchHint: string
  emptyMatchTitle: string
  emptyMatchDescription: string
  actionLabel: string
  matches: StockMovement[]
  linkedRows: Array<{
    id: string
    stockId: string
    movement: StockMovement | undefined
    quantity: number
    amount: string
  }>
  draft: LinkDraft
  pending: boolean
  onDraftChange: (draft: LinkDraft) => void
  onLink: (targetId: string, quantity: number) => void
  onChangeQuantity: (stockId: string, quantity: number) => void
  onUnlink: (stockId: string) => void
}) {
  const remaining = document.remainingQuantity ?? 0
  const linked = document.linkedQuantity ?? 0
  const status = linkStatus(linked, remaining)
  const product = productLabel(document)
  const active = resolveDraft(draft, matches, remaining)
  const selectedMatch = matches.find((row) => row.id === active.targetId) ?? null
  const maxQuantity = selectedMatch ? Math.min(selectedMatch.bags, remaining) : remaining
  const issue = selectedMatch ? quantityIssue(active.quantity, maxQuantity) : null
  const parsedQuantity = Number(active.quantity)
  const postAmount =
    selectedMatch && !issue ? parsedQuantity * matchingRate(document, selectedMatch) : 0

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <CardTitle className="flex flex-wrap items-center gap-2">
              {documentNoun} #{document.documentNumber}
              <Badge variant={status.variant}>{status.label}</Badge>
            </CardTitle>
            <CardDescription>
              {document.tradingLedgerName} · {formatDateKey(document.entryDate)} ·{' '}
              {product.variety} · {product.size}
            </CardDescription>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold tabular-nums">{formatBags(remaining)}</p>
            <p className="text-muted-foreground text-xs">still to link</p>
          </div>
        </div>
        <p className="text-muted-foreground text-sm">
          Linked {formatBags(linked)} of {formatBags(document.totalQuantity)} · Amount{' '}
          <span className="tabular-nums">{formatAmount(Number(document.totalAmount))}</span>
        </p>
      </CardHeader>
      <CardContent className="grid gap-5">
        <section className="grid gap-2">
          <h2 className="text-sm font-medium">{linkedTitle}</h2>
          {linkedRows.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No {stockLabel.toLowerCase()} linked yet.
            </p>
          ) : (
            <div className="divide-y rounded-2xl border">
              {linkedRows.map((row) => (
                <div
                  key={row.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-3"
                >
                  <div className="grid gap-0.5">
                    <p className="font-mono font-medium">
                      {stockLabel} #{row.movement?.number ?? '—'}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {row.movement
                        ? `${row.movement.party} · ${row.movement.variety} · ${row.movement.size}`
                        : 'Linked stock movement'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="tabular-nums font-medium">{formatBags(row.quantity)}</p>
                      <p className="text-muted-foreground text-xs tabular-nums">
                        {formatAmount(Number(row.amount))}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pending}
                        onClick={() => onChangeQuantity(row.stockId, row.quantity)}
                      >
                        Change quantity
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={pending}
                        onClick={() => onUnlink(row.stockId)}
                      >
                        Unlink
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="grid gap-2">
          <div className="grid gap-1">
            <h2 className="text-sm font-medium">{matchTitle}</h2>
            <p className="text-muted-foreground text-xs">{matchHint}</p>
          </div>
          {remaining <= 0 ? (
            <p className="text-muted-foreground text-sm">
              This {documentNoun.toLowerCase()} is fully linked. Unlink or change a quantity to
              reopen it.
            </p>
          ) : matches.length === 0 ? (
            <TradingEmpty title={emptyMatchTitle} description={emptyMatchDescription} />
          ) : (
            <div className="grid gap-3">
              {matches.length > 1
                ? matches.map((movement) => {
                    const selectedRow = movement.id === active.targetId
                    return (
                      <button
                        key={movement.id}
                        type="button"
                        aria-pressed={selectedRow}
                        onClick={() =>
                          onDraftChange({
                            targetId: movement.id,
                            quantity: defaultQuantity(movement.bags, remaining),
                          })
                        }
                        className={cn(
                          'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-3 text-left transition-colors',
                          selectedRow ? 'border-primary/40 bg-primary/5' : 'hover:bg-muted/60',
                        )}
                      >
                        <div className="grid gap-0.5">
                          <p className="font-mono font-medium">
                            {stockLabel} #{movement.number}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {movement.party} · {formatDateKey(movement.entryDate)} ·{' '}
                            {movement.variety} · {movement.size}
                          </p>
                        </div>
                        <p className="tabular-nums font-medium">{formatBags(movement.bags)}</p>
                      </button>
                    )
                  })
                : null}
              {selectedMatch ? (
                <div className="grid gap-3 rounded-2xl border p-4">
                  <p className="text-sm">
                    {stockLabel} #{selectedMatch.number} · {formatBags(selectedMatch.bags)} ·{' '}
                    {selectedMatch.variety} · {selectedMatch.size}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:items-end">
                    <Field>
                      <FieldLabel htmlFor={`link-qty-${document.id}`}>Bags to link</FieldLabel>
                      <Input
                        id={`link-qty-${document.id}`}
                        inputMode="numeric"
                        value={active.quantity}
                        onChange={(event) =>
                          onDraftChange({
                            targetId: selectedMatch.id,
                            quantity: event.target.value,
                          })
                        }
                      />
                    </Field>
                    <p className="text-muted-foreground text-sm">
                      {issue
                        ? issue
                        : `Posts ${formatAmount(postAmount)} for ${formatBags(parsedQuantity)}.`}
                    </p>
                    <Button
                      className="w-full sm:w-auto"
                      disabled={pending || issue !== null}
                      onClick={() => onLink(selectedMatch.id, Number(active.quantity))}
                    >
                      {actionLabel}
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  Choose a {stockLabel.toLowerCase()} to pair with this {documentNoun.toLowerCase()}.
                </p>
              )}
            </div>
          )}
        </section>
      </CardContent>
    </Card>
  )
}

function UnlinkedMovements({
  title,
  emptyTitle,
  emptyDescription,
  stockLabel,
  waitingLabel,
  movements,
  waitingIds,
  onPick,
}: {
  title: string
  emptyTitle: string
  emptyDescription: string
  stockLabel: string
  waitingLabel: string
  movements: StockMovement[]
  waitingIds: Set<string>
  onPick: (id: string) => void
}) {
  const groups = groupByParty(movements)

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-base font-semibold">{title}</h2>
      {movements.length === 0 ? (
        <TradingEmpty title={emptyTitle} description={emptyDescription} />
      ) : (
        groups.map(([party, rows]) => (
          <div key={party} className="flex flex-col gap-2">
            <h3 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
              {party}
            </h3>
            <div className="grid gap-2 md:hidden">
              {rows.map((movement) => {
                const waiting = waitingIds.has(movement.id)
                const body = (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-mono font-medium">
                        {stockLabel} #{movement.number}
                      </p>
                      <Badge variant={waiting ? 'outline' : 'secondary'}>
                        {waiting ? waitingLabel : 'Can link'}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      {formatDateKey(movement.entryDate)} · {movement.variety} · {movement.size}
                    </p>
                    <p className="tabular-nums text-sm font-medium">{formatBags(movement.bags)}</p>
                  </>
                )
                return waiting ? (
                  <div
                    key={movement.id}
                    className="border-border bg-card grid gap-1 rounded-2xl border p-3.5"
                  >
                    {body}
                  </div>
                ) : (
                  <button
                    key={movement.id}
                    type="button"
                    onClick={() => onPick(movement.id)}
                    className="border-border bg-card grid gap-1 rounded-2xl border p-3.5 text-left hover:bg-muted/60"
                  >
                    {body}
                  </button>
                )
              })}
            </div>
            <div className={cn(TRADING_TABLE_SHELL, 'hidden md:block')}>
              <Table className={TABLE_GRID_CLASS}>
                <TableHeader>
                  <TableRow className="border-0">
                    <TableHead className={getHeadClassName(MOVE_META.number, false)}>
                      {stockLabel}
                    </TableHead>
                    <TableHead className={getHeadClassName(MOVE_META.product, false)}>
                      Product
                    </TableHead>
                    <TableHead className={getHeadClassName(MOVE_META.bags, false)}>Bags</TableHead>
                    <TableHead className={getHeadClassName(MOVE_META.status, false)}>
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="[&_tr:last-child]:border-0">
                  {rows.map((movement) => {
                    const waiting = waitingIds.has(movement.id)
                    return (
                      <TableRow
                        key={movement.id}
                        className={cn(
                          'even:bg-muted/20 hover:bg-muted/40 border-0',
                          !waiting && 'cursor-pointer',
                        )}
                        onClick={waiting ? undefined : () => onPick(movement.id)}
                      >
                        <TableCell className={getCellClassName(MOVE_META.number)}>
                          #{movement.number}
                        </TableCell>
                        <TableCell className={getCellClassName(MOVE_META.product)}>
                          {movement.variety} · {movement.size}
                        </TableCell>
                        <TableCell className={getCellClassName(MOVE_META.bags)}>
                          {movement.bags.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className={getCellClassName(MOVE_META.status)}>
                          <Badge variant={waiting ? 'outline' : 'secondary'}>
                            {waiting ? waitingLabel : 'Can link'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        ))
      )}
    </section>
  )
}

export function LinkingPage() {
  const purchases = usePurchases()
  const sales = useSales()
  const receives = useCompanyReceives()
  const dispatches = useCompanyDispatches()
  const purchaseLinks = usePurchaseLinks()
  const saleLinks = useSaleLinks()
  const [tab, setTab] = useState<LinkKind>('purchase')
  const [selectedPurchaseId, setSelectedPurchaseId] = useState<string | null>(null)
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null)
  const [purchaseDraft, setPurchaseDraft] = useState<LinkDraft>({ targetId: '', quantity: '' })
  const [saleDraft, setSaleDraft] = useState<LinkDraft>({ targetId: '', quantity: '' })
  const [pending, setPending] = useState(false)
  const [qtyDialog, setQtyDialog] = useState<{
    kind: LinkKind
    id: string
    quantity: string
  } | null>(null)
  const [unlinkTarget, setUnlinkTarget] = useState<{
    kind: LinkKind
    id: string
  } | null>(null)

  const entryPurchases = useMemo(
    () =>
      sortDocuments(
        (purchases.data ?? []).filter((row) => row.kind === 'entry' && row.status === 'posted'),
      ),
    [purchases.data],
  )
  const bookings = useMemo(
    () =>
      sortDocuments(
        (sales.data ?? []).filter((row) => row.kind === 'booking' && row.status === 'posted'),
      ),
    [sales.data],
  )
  const postedReceives = useMemo(
    () => postedReceivesForLinking(receives.data ?? []),
    [receives.data],
  )
  const unlinkedReceives = postedReceives.filter((row) => !row.linkedPurchaseId)
  const postedDispatches = useMemo(
    () => postedDispatchesForLinking(dispatches.data ?? []),
    [dispatches.data],
  )
  const unlinkedDispatches = postedDispatches.filter((row) => !row.linkedSaleId)
  const purchaseLinksByPurchase = useMemo(() => {
    const grouped = new Map<string, PurchaseLink[]>()
    for (const link of purchaseLinks.data ?? []) {
      const current = grouped.get(link.purchaseId) ?? []
      current.push(link)
      grouped.set(link.purchaseId, current)
    }
    return grouped
  }, [purchaseLinks.data])
  const saleLinksBySale = useMemo(() => {
    const grouped = new Map<string, SaleLink[]>()
    for (const link of saleLinks.data ?? []) {
      const current = grouped.get(link.saleId) ?? []
      current.push(link)
      grouped.set(link.saleId, current)
    }
    return grouped
  }, [saleLinks.data])
  const receiveById = useMemo(
    () => new Map(postedReceives.map((row) => [row.id, row])),
    [postedReceives],
  )
  const dispatchById = useMemo(
    () => new Map(postedDispatches.map((row) => [row.id, row])),
    [postedDispatches],
  )

  const selectedPurchase =
    entryPurchases.find((row) => row.id === selectedPurchaseId) ?? entryPurchases[0] ?? null
  const selectedBooking = bookings.find((row) => row.id === selectedSaleId) ?? bookings[0] ?? null

  const openPurchases = entryPurchases.filter((row) => (row.remainingQuantity ?? 0) > 0)
  const openBookings = bookings.filter((row) => (row.remainingQuantity ?? 0) > 0)
  const waitingReceives = unlinkedReceives.filter(
    (receive) => !openPurchases.some((purchase) => receiveMatchesPurchase(receive, purchase)),
  )
  const waitingDispatches = unlinkedDispatches.filter(
    (dispatch) => !openBookings.some((booking) => dispatchMatchesBooking(dispatch, booking)),
  )

  const loading =
    purchases.isLoading ||
    sales.isLoading ||
    receives.isLoading ||
    dispatches.isLoading ||
    purchaseLinks.isLoading ||
    saleLinks.isLoading
  const loadError =
    purchases.isError ||
    sales.isError ||
    receives.isError ||
    dispatches.isError ||
    purchaseLinks.isError ||
    saleLinks.isError
  const isRefreshing =
    purchases.isFetching ||
    sales.isFetching ||
    receives.isFetching ||
    dispatches.isFetching ||
    purchaseLinks.isFetching ||
    saleLinks.isFetching

  async function refreshLinks() {
    await Promise.all([
      receives.refetch(),
      purchases.refetch(),
      dispatches.refetch(),
      sales.refetch(),
      purchaseLinks.refetch(),
      saleLinks.refetch(),
    ])
  }

  function pickReceive(receiveId: string) {
    const receive = unlinkedReceives.find((row) => row.id === receiveId)
    if (!receive) return
    const purchase =
      openPurchases.find((row) => receiveMatchesPurchase(receive, row)) ??
      (selectedPurchase && receiveMatchesPurchase(receive, selectedPurchase)
        ? selectedPurchase
        : null)
    if (!purchase) return
    setSelectedPurchaseId(purchase.id)
    setPurchaseDraft({
      targetId: receive.id,
      quantity: defaultQuantity(receive.totalBags, purchase.remainingQuantity ?? 0),
    })
  }

  function pickDispatch(dispatchId: string) {
    const dispatch = unlinkedDispatches.find((row) => row.id === dispatchId)
    if (!dispatch) return
    const booking =
      openBookings.find((row) => dispatchMatchesBooking(dispatch, row)) ??
      (selectedBooking && dispatchMatchesBooking(dispatch, selectedBooking)
        ? selectedBooking
        : null)
    if (!booking) return
    setSelectedSaleId(booking.id)
    setSaleDraft({
      targetId: dispatch.id,
      quantity: defaultQuantity(dispatch.totalBags, booking.remainingQuantity ?? 0),
    })
  }

  const purchaseMatches = selectedPurchase
    ? unlinkedReceives
        .filter((receive) => receiveMatchesPurchase(receive, selectedPurchase))
        .map(receiveMovement)
    : []
  const saleMatches = selectedBooking
    ? unlinkedDispatches
        .filter((dispatch) => dispatchMatchesBooking(dispatch, selectedBooking))
        .map(dispatchMovement)
    : []

  const openCount = tab === 'purchase' ? openPurchases.length : openBookings.length
  const unlinkedCount = tab === 'purchase' ? unlinkedReceives.length : unlinkedDispatches.length

  return (
    <PageContent>
      <TradingCountStrip
        icon={Link2}
        label={`${openCount} open · ${unlinkedCount} unlinked`}
        isRefreshing={isRefreshing}
        onRefresh={() => void refreshLinks()}
      />
      {loadError ? (
        <TradingEmpty title="Could not load linking" description="Refresh the page and try again." />
      ) : loading ? (
        <div className="grid gap-3">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-72" />
          <Skeleton className="h-40" />
        </div>
      ) : (
        <MotionConfig reducedMotion="user">
          <Tabs value={tab} onValueChange={(value) => setTab(value as LinkKind)} className="gap-3">
            <TabsList className="bg-muted h-11 w-full gap-0 rounded-full p-1 shadow-none group-data-horizontal/tabs:h-11">
              {(
                [
                  { value: 'purchase', label: 'Purchase', count: openPurchases.length },
                  { value: 'sale', label: 'Sale', count: openBookings.length },
                ] as const
              ).map(({ value, label, count }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="text-muted-foreground data-active:text-foreground relative h-9 flex-1 rounded-full px-1.5 text-sm font-medium whitespace-nowrap shadow-none transition-colors data-active:bg-transparent data-active:font-semibold data-active:shadow-none dark:data-active:bg-transparent"
                >
                  {tab === value ? (
                    <motion.span
                      layoutId="linking-tab-pill"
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
            <TabsContent value="purchase">
              {selectedPurchase ? (
                <div className="grid items-start gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
                  <DocumentQueue
                    documents={entryPurchases}
                    selectedId={selectedPurchase.id}
                    noun="Purchase"
                    onSelect={(id) => {
                      setSelectedPurchaseId(id)
                      setPurchaseDraft({ targetId: '', quantity: '' })
                    }}
                  />
                  <div className="grid gap-4">
                    <SelectedDocumentCard
                      document={selectedPurchase}
                      documentNoun="Purchase"
                      stockLabel="Receiving pass"
                      linkedTitle="Linked receiving passes"
                      matchTitle="Pair with a receiving gate pass"
                      matchHint="Same party, variety, and bag size. Confirm the bags, then link."
                      emptyMatchTitle="No matching receiving pass"
                      emptyMatchDescription="Only posted, unlinked receives for the same party, variety, and bag size can be linked."
                      actionLabel="Link receive"
                      matches={purchaseMatches}
                      linkedRows={(purchaseLinksByPurchase.get(selectedPurchase.id) ?? []).map(
                        (link) => {
                          const receive = receiveById.get(link.receivingGatePassId)
                          return {
                            id: link.id,
                            stockId: link.receivingGatePassId,
                            movement: receive ? receiveMovement(receive) : undefined,
                            quantity: link.quantity,
                            amount: link.amount,
                          }
                        },
                      )}
                      draft={purchaseDraft}
                      pending={pending}
                      onDraftChange={setPurchaseDraft}
                      onLink={(targetId, quantity) => {
                        setPending(true)
                        void createPurchaseLink({
                          purchaseId: selectedPurchase.id,
                          receivingGatePassId: targetId,
                          quantity,
                        })
                          .then(() => refreshLinks())
                          .then(() => setPurchaseDraft({ targetId: '', quantity: '' }))
                          .catch((error: unknown) => {
                            toast.add({
                              type: 'error',
                              title: tradingErrorMessage(error, 'Could not link purchase'),
                            })
                          })
                          .finally(() => setPending(false))
                      }}
                      onChangeQuantity={(stockId, quantity) =>
                        setQtyDialog({
                          kind: 'purchase',
                          id: stockId,
                          quantity: String(quantity),
                        })
                      }
                      onUnlink={(stockId) => setUnlinkTarget({ kind: 'purchase', id: stockId })}
                    />
                    <UnlinkedMovements
                      title="Unlinked receiving gate passes"
                      emptyTitle="No unlinked receiving gate passes"
                      emptyDescription="Posted receives that are not linked to a purchase appear here."
                      stockLabel="Pass"
                      waitingLabel="Needs purchase"
                      movements={unlinkedReceives.map(receiveMovement)}
                      waitingIds={new Set(waitingReceives.map((row) => row.id))}
                      onPick={pickReceive}
                    />
                  </div>
                </div>
              ) : (
                <TradingEmpty
                  title="No purchase entries"
                  description="Posted purchase entries appear here so they can be linked to receiving gate passes."
                />
              )}
            </TabsContent>
            <TabsContent value="sale">
              {selectedBooking ? (
                <div className="grid items-start gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
                  <DocumentQueue
                    documents={bookings}
                    selectedId={selectedBooking.id}
                    noun="Booking"
                    onSelect={(id) => {
                      setSelectedSaleId(id)
                      setSaleDraft({ targetId: '', quantity: '' })
                    }}
                  />
                  <div className="grid gap-4">
                    <SelectedDocumentCard
                      document={selectedBooking}
                      documentNoun="Booking"
                      stockLabel="Dispatch"
                      linkedTitle="Linked trading dispatches"
                      matchTitle="Pair with a trading dispatch"
                      matchHint="Same party, variety, and bag size. Confirm the bags, then link."
                      emptyMatchTitle="No matching trading dispatch"
                      emptyMatchDescription="Only posted, unlinked dispatches for the same party, variety, and bag size can be linked."
                      actionLabel="Link dispatch"
                      matches={saleMatches}
                      linkedRows={(saleLinksBySale.get(selectedBooking.id) ?? []).map((link) => {
                        const dispatch = dispatchById.get(link.shedDispatchId)
                        return {
                          id: link.id,
                          stockId: link.shedDispatchId,
                          movement: dispatch ? dispatchMovement(dispatch) : undefined,
                          quantity: link.quantity,
                          amount: link.amount,
                        }
                      })}
                      draft={saleDraft}
                      pending={pending}
                      onDraftChange={setSaleDraft}
                      onLink={(targetId, quantity) => {
                        setPending(true)
                        void createSaleLink({
                          saleId: selectedBooking.id,
                          shedDispatchId: targetId,
                          quantity,
                        })
                          .then(() => refreshLinks())
                          .then(() => setSaleDraft({ targetId: '', quantity: '' }))
                          .catch((error: unknown) => {
                            toast.add({
                              type: 'error',
                              title: tradingErrorMessage(error, 'Could not link booking'),
                            })
                          })
                          .finally(() => setPending(false))
                      }}
                      onChangeQuantity={(stockId, quantity) =>
                        setQtyDialog({
                          kind: 'sale',
                          id: stockId,
                          quantity: String(quantity),
                        })
                      }
                      onUnlink={(stockId) => setUnlinkTarget({ kind: 'sale', id: stockId })}
                    />
                    <UnlinkedMovements
                      title="Unlinked trading dispatches"
                      emptyTitle="No unlinked trading dispatches"
                      emptyDescription="Posted trading dispatches that are not linked to a booking appear here."
                      stockLabel="Dispatch"
                      waitingLabel="Needs booking"
                      movements={unlinkedDispatches.map(dispatchMovement)}
                      waitingIds={new Set(waitingDispatches.map((row) => row.id))}
                      onPick={pickDispatch}
                    />
                  </div>
                </div>
              ) : (
                <TradingEmpty
                  title="No booking gate passes"
                  description="Posted booking gate passes appear here so they can be linked to trading dispatches."
                />
              )}
            </TabsContent>
          </Tabs>
        </MotionConfig>
      )}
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
            .then(() => refreshLinks())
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
            .then(() => refreshLinks())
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
    </PageContent>
  )
}
