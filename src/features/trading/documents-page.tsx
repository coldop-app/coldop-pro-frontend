import { useMemo, useState } from 'react'
import { FileText, Plus } from 'lucide-react'

import { DatePickerInput } from '@/components/date-picker'
import { PageContent } from '@/components/layout/page-content'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { ListPaginationFooter } from '@/features/finances/components/list-pagination-footer'
import {
  getCellClassName,
  getHeadClassName,
  STICKY_TABLE_SCROLL_CLASS,
  TABLE_GRID_CLASS,
  type TableColumnMeta,
} from '@/features/finances/components/table-styles'
import { PAGE_SIZE_OPTIONS, usePagination } from '@/features/finances/hooks/use-pagination'
import { formatDateKey, parseDateKey, toDateKey } from '@/features/finances/shared/date-keys'
import { formatAmount } from '@/features/finances/shared/format-currency'
import {
  createPurchase,
  createSale,
  updatePurchase,
  updateSale,
  voidPurchase,
  voidSale,
  type TradingDocument,
} from '@/features/trading/api.ts'
import {
  usePurchases,
  useSales,
  useTradingCatalog,
  useTradingLedgers,
} from '@/features/trading/hooks.ts'
import {
  TRADING_TABLE_SHELL,
  TradingCountStrip,
  TradingEmpty,
  TradingFab,
  TradingRowMenu,
  TradingRowMenuItem,
  TradingToolbar,
} from '@/features/trading/list-chrome.tsx'
import {
  ConfirmDialog,
  TextPromptDialog,
  TradingComboboxField,
  TradingFormDialog,
  TradingSelectField,
  tradingErrorMessage,
} from '@/features/trading/ui.tsx'
import { useStickyTableScroll } from '@/lib/table/use-sticky-table-scroll'
import { cn } from '@/lib/utils'

function todayKey() {
  return toDateKey(new Date())
}

const DOCUMENT_FORM_ID = 'trading-document-form'
const META = {
  number: { compact: true, mono: true } satisfies TableColumnMeta,
  kind: { compact: true } satisfies TableColumnMeta,
  party: { wrap: true } satisfies TableColumnMeta,
  date: { compact: true } satisfies TableColumnMeta,
  qty: { align: 'right', numeric: true } satisfies TableColumnMeta,
  amount: { align: 'right', numeric: true } satisfies TableColumnMeta,
  status: { compact: true } satisfies TableColumnMeta,
  actions: { compact: true } satisfies TableColumnMeta,
}

type RegisterKind = 'purchase' | 'sale'

function kindLabel(kind: string, register: RegisterKind) {
  if (register === 'purchase') {
    return kind === 'direct' ? 'Direct purchase' : 'Purchase entry'
  }
  return kind === 'direct' ? 'Direct sale' : 'Booking gate pass'
}

function statusLabel(status: string) {
  return status === 'voided' ? 'Voided' : 'Posted'
}

function DocumentFormDialog({
  open,
  title,
  description,
  submitLabel,
  kindOptions,
  onOpenChange,
  onCreate,
}: {
  open: boolean
  title: string
  description: string
  submitLabel: string
  kindOptions: { value: string; label: string }[]
  onOpenChange: (open: boolean) => void
  onCreate: (body: {
    tradingLedgerId: string
    kind: string
    entryDate: string
    remarks?: string | null
    lines: { varietyName: string; bagSizeName: string; quantity: number; rate: number }[]
  }) => Promise<unknown>
}) {
  const ledgers = useTradingLedgers()
  const catalog = useTradingCatalog()
  const [tradingLedgerId, setTradingLedgerId] = useState('')
  const [kind, setKind] = useState(kindOptions[0]?.value ?? '')
  const [entryDate, setEntryDate] = useState(todayKey())
  const [varietyName, setVarietyName] = useState('')
  const [bagSizeName, setBagSizeName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [rate, setRate] = useState('0')
  const [remarks, setRemarks] = useState('')
  const [pending, setPending] = useState(false)
  const amount = Number(quantity) * Number(rate)
  const partyOptions = (ledgers.data ?? []).map((ledger) => ({
    id: ledger.id,
    label: ledger.phone ? `${ledger.name} · ${ledger.phone}` : ledger.name,
  }))

  return (
    <TradingFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      formId={DOCUMENT_FORM_ID}
      submitLabel={submitLabel}
      pending={pending}
    >
      <form
        id={DOCUMENT_FORM_ID}
        onSubmit={(event) => {
          event.preventDefault()
          if (!tradingLedgerId || !varietyName || !bagSizeName) {
            toast.add({ type: 'error', title: 'Select a party, variety, and bag size.' })
            return
          }
          setPending(true)
          void onCreate({
            tradingLedgerId,
            kind,
            entryDate,
            remarks: remarks || null,
            lines: [
              {
                varietyName,
                bagSizeName,
                quantity: Number(quantity),
                rate: Number(rate),
              },
            ],
          })
            .then(() => onOpenChange(false))
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not save document'),
              })
            })
            .finally(() => setPending(false))
        }}
      >
        <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TradingComboboxField
            id="trading-document-party"
            label="Trading ledger"
            value={tradingLedgerId}
            onValueChange={setTradingLedgerId}
            placeholder="Search parties…"
            emptyMessage="No trading ledgers found."
            options={partyOptions}
          />
          <TradingSelectField
            id="trading-document-kind"
            label="Document type"
            value={kind}
            onValueChange={setKind}
            placeholder="Select type"
            options={kindOptions}
          />
          <Field>
            <DatePickerInput
              id="trading-document-date"
              label="Date"
              value={parseDateKey(entryDate)}
              onChange={(date) => setEntryDate(date ? toDateKey(date) : todayKey())}
            />
          </Field>
          <TradingSelectField
            id="trading-document-variety"
            label="Variety"
            value={varietyName}
            onValueChange={setVarietyName}
            placeholder="Select variety"
            options={(catalog.data?.varieties ?? []).map((name) => ({
              value: name,
              label: name,
            }))}
          />
          <TradingSelectField
            id="trading-document-size"
            label="Bag size"
            value={bagSizeName}
            onValueChange={setBagSizeName}
            placeholder="Select bag size"
            options={(catalog.data?.bagSizes ?? []).map((name) => ({
              value: name,
              label: name,
            }))}
          />
          <Field>
            <FieldLabel htmlFor="trading-document-qty">Quantity</FieldLabel>
            <Input
              id="trading-document-qty"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="trading-document-rate">Rate</FieldLabel>
            <Input
              id="trading-document-rate"
              value={rate}
              onChange={(event) => setRate(event.target.value)}
            />
          </Field>
          <Field className="md:col-span-2">
            <FieldLabel htmlFor="trading-document-remarks">Remarks</FieldLabel>
            <Textarea
              id="trading-document-remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
            />
          </Field>
        </FieldGroup>
        <p className="mt-4 text-sm">
          Amount <span className="font-medium tabular-nums">{formatAmount(amount)}</span>
        </p>
      </form>
    </TradingFormDialog>
  )
}

function DocumentActions({
  row,
  onEditRemarks,
  onVoid,
}: {
  row: TradingDocument
  onEditRemarks: (row: TradingDocument) => void
  onVoid: (row: TradingDocument) => void
}) {
  const canVoid = row.status === 'posted' && row.kind !== 'direct'
  return (
    <TradingRowMenu label={`Actions for document ${row.documentNumber}`}>
      <TradingRowMenuItem onClick={() => onEditRemarks(row)}>Edit remarks</TradingRowMenuItem>
      {canVoid ? (
        <TradingRowMenuItem variant="destructive" onClick={() => onVoid(row)}>
          Void
        </TradingRowMenuItem>
      ) : null}
    </TradingRowMenu>
  )
}

function RegisterPage({
  register,
  titleNoun,
  addLabel,
  emptyTitle,
  emptyDescription,
  kindOptions,
  createTitle,
  createDescription,
  createSubmit,
  rows,
  isFetching,
  onRefresh,
  onCreate,
  onVoid,
  onSaveRemarks,
}: {
  register: RegisterKind
  titleNoun: string
  addLabel: string
  emptyTitle: string
  emptyDescription: string
  kindOptions: { value: string; label: string }[]
  createTitle: string
  createDescription: string
  createSubmit: string
  rows: TradingDocument[]
  isFetching: boolean
  onRefresh: () => void
  onCreate: (body: {
    tradingLedgerId: string
    kind: string
    entryDate: string
    remarks?: string | null
    lines: { varietyName: string; bagSizeName: string; quantity: number; rate: number }[]
  }) => Promise<unknown>
  onVoid: (id: string) => Promise<unknown>
  onSaveRemarks: (id: string, remarks: string) => Promise<unknown>
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [kindFilter, setKindFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [remarksTarget, setRemarksTarget] = useState<TradingDocument | null>(null)
  const [remarksValue, setRemarksValue] = useState('')
  const [voidTarget, setVoidTarget] = useState<TradingDocument | null>(null)
  const [pending, setPending] = useState(false)
  const resetKey = `${search}|${kindFilter}|${statusFilter}`
  const { scrollRef, onScroll, isHeaderScrolled } = useStickyTableScroll({
    deps: [resetKey],
  })

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return rows
      .filter((row) => {
        if (kindFilter !== 'all' && row.kind !== kindFilter) return false
        if (statusFilter !== 'all' && row.status !== statusFilter) return false
        if (!query) return true
        return [
          String(row.documentNumber),
          row.tradingLedgerName,
          kindLabel(row.kind, register),
          row.remarks ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(query)
      })
      .sort((left, right) => right.documentNumber - left.documentNumber)
  }, [kindFilter, register, rows, search, statusFilter])

  const pagination = usePagination(filtered, resetKey)
  const kindItems = [{ value: 'all', label: 'All types' }, ...kindOptions]
  const statusItems = [
    { value: 'all', label: 'All statuses' },
    { value: 'posted', label: 'Posted' },
    { value: 'voided', label: 'Voided' },
  ]

  const filters = (
    <>
      <Select
        value={kindFilter}
        onValueChange={(value) => setKindFilter(value ?? 'all')}
        items={kindItems}
      >
        <SelectTrigger className="w-full min-w-40 md:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {kindItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={statusFilter}
        onValueChange={(value) => setStatusFilter(value ?? 'all')}
        items={statusItems}
      >
        <SelectTrigger className="w-full min-w-36 md:w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statusItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  )

  return (
    <PageContent className="pb-24 md:pb-4">
      <TradingCountStrip
        icon={FileText}
        label={
          rows.length === 1 ? `1 ${titleNoun}` : `${rows.length} ${titleNoun}s`
        }
        isRefreshing={isFetching}
        onRefresh={onRefresh}
      />
      <TradingToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={`Search ${titleNoun}s…`}
        filters={filters}
        action={
          <Button type="button" className="w-full md:w-auto" onClick={() => setOpen(true)}>
            <Plus />
            {addLabel}
          </Button>
        }
      />
      {filtered.length === 0 ? (
        <TradingEmpty
          icon={FileText}
          title={search || kindFilter !== 'all' || statusFilter !== 'all' ? 'No matching documents' : emptyTitle}
          description={
            search || kindFilter !== 'all' || statusFilter !== 'all'
              ? 'Try a different search or filter.'
              : emptyDescription
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 pb-4 md:hidden">
            {filtered.map((row) => (
              <article
                key={row.id}
                className="border-border bg-card flex flex-col gap-2 rounded-2xl border p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono font-medium">#{row.documentNumber}</p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {kindLabel(row.kind, register)} · {formatDateKey(row.entryDate)}
                    </p>
                  </div>
                  <p className="shrink-0 text-base font-semibold tabular-nums">
                    {formatAmount(Number(row.totalAmount))}
                  </p>
                </div>
                <p className="text-sm">{row.tradingLedgerName}</p>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{kindLabel(row.kind, register)}</Badge>
                    <Badge variant={row.status === 'voided' ? 'destructive' : 'secondary'}>
                      {statusLabel(row.status)}
                    </Badge>
                  </div>
                  <DocumentActions
                    row={row}
                    onEditRemarks={(document) => {
                      setRemarksTarget(document)
                      setRemarksValue(document.remarks ?? '')
                    }}
                    onVoid={setVoidTarget}
                  />
                </div>
                <p className="text-muted-foreground text-xs tabular-nums">
                  {row.totalQuantity.toLocaleString('en-IN')} bags
                </p>
              </article>
            ))}
          </div>

          <div className={cn(TRADING_TABLE_SHELL, 'hidden md:block')}>
            <div
              ref={scrollRef}
              onScroll={onScroll}
              className={STICKY_TABLE_SCROLL_CLASS}
            >
              <Table className={TABLE_GRID_CLASS}>
                <TableHeader
                  className={cn(
                    'sticky top-0 z-10 [&_tr]:border-0 [&_tr]:hover:bg-transparent',
                    isHeaderScrolled && 'shadow-border/80 shadow-[0_1px_0_0]',
                  )}
                >
                  <TableRow className="border-0">
                    <TableHead className={getHeadClassName(META.number, isHeaderScrolled)}>
                      No.
                    </TableHead>
                    <TableHead className={getHeadClassName(META.kind, isHeaderScrolled)}>
                      Type
                    </TableHead>
                    <TableHead className={getHeadClassName(META.party, isHeaderScrolled)}>
                      Party
                    </TableHead>
                    <TableHead className={getHeadClassName(META.date, isHeaderScrolled)}>
                      Date
                    </TableHead>
                    <TableHead className={getHeadClassName(META.qty, isHeaderScrolled)}>
                      Qty
                    </TableHead>
                    <TableHead className={getHeadClassName(META.amount, isHeaderScrolled)}>
                      Amount
                    </TableHead>
                    <TableHead className={getHeadClassName(META.status, isHeaderScrolled)}>
                      Status
                    </TableHead>
                    <TableHead className={getHeadClassName(META.actions, isHeaderScrolled)}>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="[&_tr:last-child]:border-0">
                  {pagination.pageRows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="even:bg-muted/20 hover:bg-muted/40 border-0"
                    >
                      <TableCell className={getCellClassName(META.number)}>
                        #{row.documentNumber}
                      </TableCell>
                      <TableCell className={getCellClassName(META.kind)}>
                        <Badge variant="outline">{kindLabel(row.kind, register)}</Badge>
                      </TableCell>
                      <TableCell className={getCellClassName(META.party)}>
                        {row.tradingLedgerName}
                      </TableCell>
                      <TableCell className={getCellClassName(META.date)}>
                        {formatDateKey(row.entryDate)}
                      </TableCell>
                      <TableCell className={getCellClassName(META.qty)}>
                        {row.totalQuantity.toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell className={getCellClassName(META.amount)}>
                        {formatAmount(Number(row.totalAmount))}
                      </TableCell>
                      <TableCell className={getCellClassName(META.status)}>
                        <Badge variant={row.status === 'voided' ? 'destructive' : 'secondary'}>
                          {statusLabel(row.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className={getCellClassName(META.actions)}>
                        <DocumentActions
                          row={row}
                          onEditRemarks={(document) => {
                            setRemarksTarget(document)
                            setRemarksValue(document.remarks ?? '')
                          }}
                          onVoid={setVoidTarget}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <ListPaginationFooter
              rangeStart={pagination.rangeStart}
              rangeEnd={pagination.rangeEnd}
              totalItems={filtered.length}
              itemLabel={`${titleNoun}s`}
              currentPage={pagination.currentPage}
              totalPages={pagination.pageCount}
              pageSize={pagination.pageSize}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
              onPageSizeChange={pagination.setPageSize}
              onPreviousPage={pagination.previousPage}
              onNextPage={pagination.nextPage}
              isPreviousDisabled={pagination.isPreviousDisabled}
              isNextDisabled={pagination.isNextDisabled}
            />
          </div>
        </>
      )}
      <TradingFab label={addLabel} onClick={() => setOpen(true)} />
      {open ? (
        <DocumentFormDialog
          open={open}
          title={createTitle}
          description={createDescription}
          submitLabel={createSubmit}
          kindOptions={kindOptions}
          onOpenChange={setOpen}
          onCreate={onCreate}
        />
      ) : null}
      <TextPromptDialog
        open={remarksTarget !== null}
        title="Edit remarks"
        label="Remarks"
        value={remarksValue}
        onValueChange={setRemarksValue}
        confirmLabel="Save remarks"
        multiline
        pending={pending}
        onOpenChange={(next) => {
          if (!next) setRemarksTarget(null)
        }}
        onConfirm={() => {
          if (!remarksTarget) return
          setPending(true)
          void onSaveRemarks(remarksTarget.id, remarksValue)
            .then(() => setRemarksTarget(null))
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not update remarks'),
              })
            })
            .finally(() => setPending(false))
        }}
      />
      <ConfirmDialog
        open={voidTarget !== null}
        title="Void document"
        description="Voiding is allowed only when this document has no links."
        confirmLabel="Void"
        destructive
        pending={pending}
        onOpenChange={(next) => {
          if (!next) setVoidTarget(null)
        }}
        onConfirm={() => {
          if (!voidTarget) return
          setPending(true)
          void onVoid(voidTarget.id)
            .then(() => setVoidTarget(null))
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not void document'),
              })
            })
            .finally(() => setPending(false))
        }}
      />
    </PageContent>
  )
}

export function PurchasesPage() {
  const purchases = usePurchases()
  return (
    <RegisterPage
      register="purchase"
      titleNoun="purchase"
      addLabel="Add purchase"
      emptyTitle="No purchases yet"
      emptyDescription="Direct purchases post immediately. Purchase entries post when linked to receiving."
      kindOptions={[
        { value: 'direct', label: 'Direct purchase' },
        { value: 'entry', label: 'Purchase entry' },
      ]}
      createTitle="Add purchase"
      createDescription="Variety and bag size use the company-wide catalog."
      createSubmit="Save purchase"
      rows={purchases.data ?? []}
      isFetching={purchases.isFetching}
      onRefresh={() => void purchases.refetch()}
      onCreate={async (body) => {
        await createPurchase({
          ...body,
          kind: body.kind as 'direct' | 'entry',
        })
        await purchases.refetch()
        toast.add({ type: 'success', title: 'Purchase saved' })
      }}
      onVoid={async (id) => {
        await voidPurchase(id)
        await purchases.refetch()
      }}
      onSaveRemarks={async (id, remarks) => {
        await updatePurchase(id, { remarks })
        await purchases.refetch()
      }}
    />
  )
}

export function SalesPage() {
  const sales = useSales()
  return (
    <RegisterPage
      register="sale"
      titleNoun="sale"
      addLabel="Add sale"
      emptyTitle="No sales yet"
      emptyDescription="Direct sales post immediately. Bookings post when linked to trading dispatch."
      kindOptions={[
        { value: 'direct', label: 'Direct sale' },
        { value: 'booking', label: 'Booking gate pass' },
      ]}
      createTitle="Add sale"
      createDescription="Variety and bag size use the company-wide catalog."
      createSubmit="Save sale"
      rows={sales.data ?? []}
      isFetching={sales.isFetching}
      onRefresh={() => void sales.refetch()}
      onCreate={async (body) => {
        await createSale({
          ...body,
          kind: body.kind as 'direct' | 'booking',
        })
        await sales.refetch()
        toast.add({ type: 'success', title: 'Sale saved' })
      }}
      onVoid={async (id) => {
        await voidSale(id)
        await sales.refetch()
      }}
      onSaveRemarks={async (id, remarks) => {
        await updateSale(id, { remarks })
        await sales.refetch()
      }}
    />
  )
}
