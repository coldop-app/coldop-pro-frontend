import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Landmark,
  MoreHorizontal,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Wallet,
  X,
} from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'

import { DatePickerInput } from '@/components/date-picker'
import {
  filterAndSortOptions,
  SearchableOptionCombobox,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from '@/components/ui/item'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { toast } from '@/components/ui/toast'
import { ActiveFilterChip } from '@/features/finances/components/active-filter-chip'
import { ReportStateCard } from '@/features/finances/components/reports/report-state-card'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import { vouchersRootKey } from '@/features/finances/hooks/query-keys'
import { useLedgers } from '@/features/finances/hooks/use-ledgers'
import {
  useCancelVoucher,
  useCreateBankVouchers,
  useCreateVoucher,
  useUpdateVoucher,
} from '@/features/finances/hooks/use-voucher-mutations'
import { useVouchers } from '@/features/finances/hooks/use-vouchers'
import { isMultiLineJournal } from '@/features/finances/mappers/map-voucher'
import { isBankLedger, isCashOrBankLedger } from '@/features/finances/mappers/map-ledger'
import { formatDateKey, parseDateKey, toDateKey } from '@/features/finances/shared/date-keys'
import type { Ledger, Voucher, VoucherFilters } from '@/features/finances/types'
import { pressScaleCompact, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

import { BankVoucherDialog } from './bank-voucher-dialog'
import { CancelVoucherDialog } from './cancel-voucher-dialog'
import { DataTable } from './data-table'
import { JournalVoucherDialog } from './journal-voucher-dialog'
import { VoucherFormDialog } from './voucher-form-dialog'
import { VoucherMobileList } from './voucher-mobile-list'

type ComboboxUiState = { search: string; open: boolean }
type VoucherDialogMode = 'bank' | 'expense' | 'journal'

const emptyCombobox = (): ComboboxUiState => ({ search: '', open: false })

function mapLedgersToOptions(ledgers: Ledger[]): ComboboxOption[] {
  return ledgers.map((ledger) => ({ id: ledger.id, label: ledger.name }))
}

function buildFilters(from?: Date, to?: Date, ledgerId?: string): VoucherFilters {
  return {
    ...(from ? { from: toDateKey(from) } : {}),
    ...(to ? { to: toDateKey(to) } : {}),
    ...(ledgerId ? { ledgerId } : {}),
  }
}

export function VoucherTab() {
  const { organizationId, readOnly } = useFinancesContext()
  const queryClient = useQueryClient()
  const { data: ledgers } = useLedgers(organizationId)
  const [search, setSearch] = useState('')
  const [voucherDialogMode, setVoucherDialogMode] = useState<VoucherDialogMode | null>(null)
  const [editVoucher, setEditVoucher] = useState<Voucher | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Voucher | null>(null)
  const [fromDate, setFromDate] = useState<Date | undefined>()
  const [toDate, setToDate] = useState<Date | undefined>()
  const [ledgerIdDraft, setLedgerIdDraft] = useState('')
  const [ledgerCombobox, setLedgerCombobox] = useState(emptyCombobox)
  const [appliedFilters, setAppliedFilters] = useState<VoucherFilters>({})
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [draftFrom, setDraftFrom] = useState<Date | undefined>()
  const [draftTo, setDraftTo] = useState<Date | undefined>()
  const [draftLedgerId, setDraftLedgerId] = useState('')
  const [draftLedgerCombobox, setDraftLedgerCombobox] = useState(emptyCombobox)
  const searchRef = useRef<HTMLInputElement>(null)

  const vouchersQuery = useVouchers(organizationId, appliedFilters)
  const vouchers = vouchersQuery.data
  const createVoucher = useCreateVoucher(organizationId)
  const createBankVouchers = useCreateBankVouchers(organizationId)
  const updateVoucher = useUpdateVoucher(organizationId)
  const cancelVoucher = useCancelVoucher(organizationId)

  const ledgerOptions = useMemo(() => mapLedgersToOptions(ledgers), [ledgers])
  const activeLedgerOptions = useMemo(
    () => mapLedgersToOptions(ledgers.filter((ledger) => ledger.active)),
    [ledgers],
  )
  const expenseOptions = useMemo(
    () =>
      mapLedgersToOptions(
        ledgers.filter((ledger) => ledger.active && ledger.nature === 'expense'),
      ),
    [ledgers],
  )
  const cashBankOptions = useMemo(
    () =>
      mapLedgersToOptions(
        ledgers.filter((ledger) => ledger.active && isCashOrBankLedger(ledger)),
      ),
    [ledgers],
  )
  const bankOptions = useMemo(
    () =>
      mapLedgersToOptions(
        ledgers.filter((ledger) => ledger.active && isBankLedger(ledger)),
      ),
    [ledgers],
  )

  const editLedgerOptions = useMemo(
    () =>
      editVoucher
        ? mapLedgersToOptions(
            ledgers.filter(
              (ledger) =>
                ledger.active || editVoucher.lines.some((line) => line.ledgerId === ledger.id),
            ),
          )
        : [],
    [editVoucher, ledgers],
  )
  const editExpenseOptions = useMemo(
    () =>
      editVoucher
        ? mapLedgersToOptions(
            ledgers.filter(
              (ledger) =>
                (ledger.active && ledger.nature === 'expense') ||
                ledger.id === editVoucher.debitLedgerId,
            ),
          )
        : [],
    [editVoucher, ledgers],
  )
  const editCashBankOptions = useMemo(
    () =>
      editVoucher
        ? mapLedgersToOptions(
            ledgers.filter(
              (ledger) =>
                (ledger.active && isCashOrBankLedger(ledger)) ||
                ledger.id === editVoucher.creditLedgerId,
            ),
          )
        : [],
    [editVoucher, ledgers],
  )

  const sortedLedgerOptions = useMemo(
    () => filterAndSortOptions(ledgerCombobox.search, ledgerOptions),
    [ledgerCombobox.search, ledgerOptions],
  )
  const sortedDraftLedgerOptions = useMemo(
    () => filterAndSortOptions(draftLedgerCombobox.search, ledgerOptions),
    [draftLedgerCombobox.search, ledgerOptions],
  )

  const editingJournal = Boolean(
    editVoucher && (editVoucher.voucherType === 'journal' || isMultiLineJournal(editVoucher)),
  )
  const editingExpense = Boolean(
    editVoucher &&
      editVoucher.voucherType === 'payment' &&
      ledgers.some(
        (ledger) => ledger.id === editVoucher.debitLedgerId && ledger.nature === 'expense',
      ) &&
      ledgers.some(
        (ledger) =>
          ledger.id === editVoucher.creditLedgerId && isCashOrBankLedger(ledger),
      ),
  )

  const filteredVouchers = useMemo(() => {
    const rows = vouchers ?? []
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((voucher) =>
      [voucher.voucherNo, voucher.debit, voucher.credit, voucher.narration, String(voucher.amount)]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [search, vouchers])

  const resetKey = `${search}|${JSON.stringify(appliedFilters)}`
  const hasDraftFilters = Boolean(fromDate || toDate || ledgerIdDraft)
  const hasAppliedFilters = Boolean(
    appliedFilters.from || appliedFilters.to || appliedFilters.ledgerId,
  )
  const filtersCount =
    Number(Boolean(appliedFilters.from)) +
    Number(Boolean(appliedFilters.to)) +
    Number(Boolean(appliedFilters.ledgerId))
  const draftDirty = Boolean(draftFrom || draftTo || draftLedgerId)
  const countLabel = `${filteredVouchers.length} voucher${filteredVouchers.length === 1 ? '' : 's'}`

  useEffect(() => {
    if (!actionsOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setActionsOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actionsOpen])

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      await queryClient.invalidateQueries({ queryKey: vouchersRootKey(organizationId) })
      toast.add({ type: 'success', title: 'Vouchers refreshed' })
    } finally {
      setIsRefreshing(false)
    }
  }

  function openFilters() {
    setDraftFrom(parseDateKey(appliedFilters.from) ?? fromDate)
    setDraftTo(parseDateKey(appliedFilters.to) ?? toDate)
    setDraftLedgerId(appliedFilters.ledgerId ?? ledgerIdDraft)
    setDraftLedgerCombobox(emptyCombobox())
    setActionsOpen(false)
    setSheetOpen(true)
  }

  function applySheetFilters() {
    setFromDate(draftFrom)
    setToDate(draftTo)
    setLedgerIdDraft(draftLedgerId)
    setAppliedFilters(buildFilters(draftFrom, draftTo, draftLedgerId))
    setSheetOpen(false)
  }

  function resetFilters() {
    setDraftFrom(undefined)
    setDraftTo(undefined)
    setDraftLedgerId('')
    setDraftLedgerCombobox(emptyCombobox())
    setFromDate(undefined)
    setToDate(undefined)
    setLedgerIdDraft('')
    setLedgerCombobox(emptyCombobox())
    setAppliedFilters({})
  }

  function clearAppliedKey(key: keyof VoucherFilters) {
    const next = { ...appliedFilters }
    delete next[key]
    setAppliedFilters(next)
    if (key === 'from') setFromDate(undefined)
    if (key === 'to') setToDate(undefined)
    if (key === 'ledgerId') {
      setLedgerIdDraft('')
      setLedgerCombobox(emptyCombobox())
    }
  }

  const desktopToolbar = (
    <>
      <Item variant="outline" size="xs" className="bg-card hidden md:flex md:gap-3.5 md:px-3.5 md:py-3">
        <ItemMedia variant="icon" className="bg-primary/10 text-primary size-6 rounded-lg md:size-8">
          <Receipt />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{countLabel}</ItemTitle>
        </ItemContent>
        <ItemActions>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn(isRefreshing && 'animate-spin')} />
            Refresh
          </Button>
        </ItemActions>
      </Item>

      <div className="border-border bg-card text-card-foreground hidden overflow-hidden rounded-xl border shadow-sm md:block">
        <div className="p-3 sm:p-4">
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="Search vouchers…"
              inputMode="search"
              aria-label="Search vouchers"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
        </div>

        <Separator />

        <div className="bg-muted/20 flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between lg:p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:items-center">
              <DatePickerInput
                id="vouchers-from"
                placeholder="From"
                value={fromDate}
                onChange={setFromDate}
                className="min-w-0 sm:w-38"
              />
              <DatePickerInput
                id="vouchers-to"
                placeholder="To"
                value={toDate}
                onChange={setToDate}
                className="min-w-0 sm:w-38"
              />
            </div>

            <div className="min-w-0 sm:w-46">
              <SearchableOptionCombobox
                id="vouchers-ledger-filter"
                name="ledgerFilter"
                value={ledgerIdDraft}
                onValueChange={setLedgerIdDraft}
                onBlur={() => {}}
                isInvalid={false}
                placeholder="All ledgers"
                emptyMessage="No ledgers found."
                options={ledgerOptions}
                sortedOptions={sortedLedgerOptions}
                search={ledgerCombobox.search}
                setSearch={(next) => setLedgerCombobox((current) => ({ ...current, search: next }))}
                open={ledgerCombobox.open}
                setOpen={(next) => setLedgerCombobox((current) => ({ ...current, open: next }))}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                className="min-w-18"
                disabled={!hasDraftFilters && !hasAppliedFilters}
                onClick={() => setAppliedFilters(buildFilters(fromDate, toDate, ledgerIdDraft))}
              >
                Apply
              </Button>
              {hasDraftFilters || hasAppliedFilters ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={resetFilters}
                >
                  <X className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Reset</span>
                </Button>
              ) : null}
            </div>
          </div>

          {readOnly ? null : (
            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:shrink-0">
              <Button
                type="button"
                className="w-full min-w-0 sm:w-auto"
                onClick={() => setVoucherDialogMode('bank')}
              >
                <Landmark />
                <span className="truncate">Bank voucher</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full min-w-0 sm:w-auto"
                onClick={() => setVoucherDialogMode('expense')}
              >
                <Wallet />
                <span className="truncate">Expense voucher</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full min-w-0 sm:w-auto"
                onClick={() => setVoucherDialogMode('journal')}
              >
                <BookOpen />
                <span className="truncate">Journal voucher</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  )

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex w-full min-w-0 flex-col gap-3">
        {/* Mobile sticky toolbar */}
        <div className="bg-background/90 sticky top-14 z-10 flex flex-col gap-2 pb-1 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2">
            <InputGroup className="h-11 min-w-0 flex-1 rounded-2xl">
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                ref={searchRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                className="text-base"
                placeholder="Search vouchers…"
                aria-label="Search vouchers"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch('')
                      searchRef.current?.focus()
                    }}
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative size-11 shrink-0 rounded-2xl"
              aria-label={filtersCount ? `Filter vouchers, ${filtersCount} active` : 'Filter vouchers'}
              aria-expanded={sheetOpen}
              onClick={openFilters}
            >
              <SlidersHorizontal />
              <AnimatePresence>
                {filtersCount ? (
                  <motion.span
                    key="badge"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={tapSpring}
                    className="bg-primary text-primary-foreground ring-background absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full text-[10px] leading-none font-semibold ring-2"
                  >
                    {filtersCount}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-11 shrink-0 rounded-2xl"
                    aria-label="More actions"
                  />
                }
              >
                <MoreHorizontal />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem className="min-h-11" disabled={isRefreshing} onClick={handleRefresh}>
                  <RefreshCw className={cn(isRefreshing && 'animate-spin')} />
                  Refresh
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <AnimatePresence initial={false}>
            {filtersCount ? (
              <motion.div
                key="active-filters"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="overflow-hidden"
              >
                <div
                  data-motion-press=""
                  className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {appliedFilters.from ? (
                      <ActiveFilterChip
                        key="from"
                        label={`From ${formatDateKey(appliedFilters.from)}`}
                        onRemove={() => clearAppliedKey('from')}
                      />
                    ) : null}
                    {appliedFilters.to ? (
                      <ActiveFilterChip
                        key="to"
                        label={`To ${formatDateKey(appliedFilters.to)}`}
                        onRemove={() => clearAppliedKey('to')}
                      />
                    ) : null}
                    {appliedFilters.ledgerId ? (
                      <ActiveFilterChip
                        key="ledger"
                        label={
                          ledgers.find((ledger) => ledger.id === appliedFilters.ledgerId)?.name ??
                          'Ledger'
                        }
                        onRemove={() => clearAppliedKey('ledgerId')}
                      />
                    ) : null}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <p className="text-muted-foreground px-0.5 text-xs font-medium">{countLabel}</p>
        </div>

        {desktopToolbar}

        {vouchersQuery.isError ? (
          <ReportStateCard
            variant="error"
            message={
              vouchersQuery.error instanceof Error
                ? vouchersQuery.error.message
                : 'Could not load vouchers'
            }
          />
        ) : vouchersQuery.isPending ? (
          <ReportStateCard variant="loading" message="Loading vouchers…" />
        ) : (
          <div
            className={cn(
              'transition-opacity duration-150',
              vouchersQuery.isPlaceholderData && 'opacity-60',
            )}
          >
            <div className="md:hidden">
              <VoucherMobileList
                key={resetKey}
                data={filteredVouchers}
                onEdit={setEditVoucher}
                onCancel={setCancelTarget}
              />
            </div>

            <div className="hidden md:block">
              <DataTable
                data={filteredVouchers}
                resetKey={resetKey}
                onEdit={setEditVoucher}
                onCancel={setCancelTarget}
              />
            </div>
          </div>
        )}

        {/* Mobile filter sheet */}
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="max-h-[85dvh] overflow-hidden rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div aria-hidden className="bg-muted-foreground/30 mx-auto mb-2 h-1 w-10 shrink-0 rounded-full" />
            <SheetHeader className="shrink-0 px-3 pt-1 pb-2">
              <SheetTitle>Filter vouchers</SheetTitle>
              <SheetDescription className="sr-only">Filter by date range and ledger.</SheetDescription>
            </SheetHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3">
              <div className="grid grid-cols-2 gap-2">
                <DatePickerInput
                  id="vouchers-sheet-from"
                  placeholder="From"
                  value={draftFrom}
                  onChange={setDraftFrom}
                />
                <DatePickerInput
                  id="vouchers-sheet-to"
                  placeholder="To"
                  value={draftTo}
                  onChange={setDraftTo}
                />
              </div>
              <SearchableOptionCombobox
                id="vouchers-sheet-ledger"
                name="sheetLedgerFilter"
                value={draftLedgerId}
                onValueChange={setDraftLedgerId}
                onBlur={() => {}}
                isInvalid={false}
                placeholder="All ledgers"
                emptyMessage="No ledgers found."
                options={ledgerOptions}
                sortedOptions={sortedDraftLedgerOptions}
                search={draftLedgerCombobox.search}
                setSearch={(next) =>
                  setDraftLedgerCombobox((current) => ({ ...current, search: next }))
                }
                open={draftLedgerCombobox.open}
                setOpen={(next) => setDraftLedgerCombobox((current) => ({ ...current, open: next }))}
              />
            </div>

            <div className="flex shrink-0 gap-2 px-3 pt-6">
              <Button
                type="button"
                variant="outline"
                className="h-12 flex-1 rounded-2xl"
                disabled={!draftDirty && !hasAppliedFilters}
                onClick={resetFilters}
              >
                Reset
              </Button>
              <Button type="button" className="h-12 flex-2 rounded-2xl" onClick={applySheetFilters}>
                Show results
              </Button>
            </div>
          </SheetContent>
        </Sheet>

        {/* Mobile FAB */}
        {readOnly ? null : (
          <>
        <AnimatePresence>
          {actionsOpen ? (
            <motion.button
              key="actions-scrim"
              type="button"
              aria-label="Close actions"
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActionsOpen(false)}
            />
          ) : null}
        </AnimatePresence>

        <div
          data-motion-press=""
          className="fixed right-4 z-40 flex flex-col items-end gap-3 select-none md:hidden"
          style={{ bottom: 'var(--mobile-tab-bar-clearance, 0px)' }}
        >
          <AnimatePresence>
            {actionsOpen
              ? [
                  { label: 'Bank voucher', icon: Landmark, mode: 'bank' as const },
                  { label: 'Expense voucher', icon: Wallet, mode: 'expense' as const },
                  { label: 'Journal voucher', icon: BookOpen, mode: 'journal' as const },
                ].map((action, index) => {
                  const Icon = action.icon
                  return (
                    <motion.button
                      key={action.label}
                      type="button"
                      className="flex items-center gap-3"
                      initial={{ opacity: 0, y: 12, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ ...tapSpring, delay: (1 - index) * 0.045 }}
                      onClick={() => {
                        setActionsOpen(false)
                        setVoucherDialogMode(action.mode)
                      }}
                    >
                      <span className="bg-popover text-popover-foreground ring-foreground/5 rounded-full px-3 py-2 text-sm font-medium shadow-lg ring-1">
                        {action.label}
                      </span>
                      <span className="bg-secondary text-secondary-foreground flex size-11 shrink-0 items-center justify-center rounded-full shadow-md">
                        <Icon className="size-5" />
                      </span>
                    </motion.button>
                  )
                })
              : null}
          </AnimatePresence>

          <motion.button
            type="button"
            aria-label={actionsOpen ? 'Close actions' : 'Create voucher'}
            aria-expanded={actionsOpen}
            whileTap={{ scale: pressScaleCompact }}
            transition={tapSpring}
            onClick={() => setActionsOpen((open) => !open)}
            className="bg-primary text-primary-foreground flex h-14 min-w-14 items-center justify-center rounded-full px-4 shadow-lg"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={actionsOpen ? 'close' : 'open'}
                className="flex"
                initial={{ opacity: 0, rotate: -90 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, rotate: 90 }}
                transition={tapSpring}
              >
                {actionsOpen ? <X className="size-6" /> : <Plus className="size-6" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
          </>
        )}

        {voucherDialogMode === 'bank' ? (
          <BankVoucherDialog
            onOpenChange={(open) => {
              if (!open && !createBankVouchers.isPending) setVoucherDialogMode(null)
            }}
            bankLedgerOptions={bankOptions}
            ledgerOptions={activeLedgerOptions}
            isPending={createBankVouchers.isPending}
            onSubmit={(values) => {
              createBankVouchers.mutate(values, { onSuccess: () => setVoucherDialogMode(null) })
            }}
          />
        ) : null}

        {voucherDialogMode === 'expense' ? (
          <VoucherFormDialog
            key="expense"
            onOpenChange={(open) => {
              if (!open && !createVoucher.isPending) setVoucherDialogMode(null)
            }}
            title="Expense voucher"
            description="Record an expense paid from cash or bank."
            submitLabel="Add Expense"
            debitLabel="Expenses"
            creditLabel="Mode of payment"
            debitPlaceholder="Select expense"
            creditPlaceholder="Select mode of payment"
            debitLedgerOptions={expenseOptions}
            creditLedgerOptions={cashBankOptions}
            isPending={createVoucher.isPending}
            onSubmit={(values) => {
              createVoucher.mutate(
                {
                  voucherType: 'payment',
                  voucherDate: values.date,
                  narration: values.narration || undefined,
                  debitLedgerId: values.debitLedgerId,
                  creditLedgerId: values.creditLedgerId,
                  amount: values.amount,
                },
                { onSuccess: () => setVoucherDialogMode(null) },
              )
            }}
          />
        ) : null}

        {voucherDialogMode === 'journal' ? (
          <JournalVoucherDialog
            onOpenChange={(open) => {
              if (!open && !createVoucher.isPending) setVoucherDialogMode(null)
            }}
            title="Journal voucher"
            description="Record multiple debit and credit ledgers on a single date."
            submitLabel="Add Journal"
            ledgerOptions={activeLedgerOptions}
            isPending={createVoucher.isPending}
            onSubmit={(values) => {
              createVoucher.mutate(
                {
                  voucherType: 'journal',
                  voucherDate: values.date,
                  narration: values.narration || undefined,
                  lines: values.lines,
                },
                { onSuccess: () => setVoucherDialogMode(null) },
              )
            }}
          />
        ) : null}

        {editVoucher && editingJournal ? (
          <JournalVoucherDialog
            key={editVoucher.id}
            onOpenChange={(open) => {
              if (!open && !updateVoucher.isPending) setEditVoucher(null)
            }}
            title={`Edit Voucher #${editVoucher.voucherNo}`}
            description="Update the journal entry details. The date must stay within its financial year."
            submitLabel="Save changes"
            ledgerOptions={editLedgerOptions}
            initialValues={{
              date: parseDateKey(editVoucher.date),
              narration: editVoucher.narration,
              debitLines: editVoucher.lines
                .filter((line) => line.side === 'debit')
                .map((line) => ({ ledgerId: line.ledgerId, amount: String(line.amount) })),
              creditLines: editVoucher.lines
                .filter((line) => line.side === 'credit')
                .map((line) => ({ ledgerId: line.ledgerId, amount: String(line.amount) })),
            }}
            isPending={updateVoucher.isPending}
            onSubmit={(values) => {
              updateVoucher.mutate(
                {
                  voucherId: editVoucher.id,
                  input: {
                    voucherDate: values.date,
                    narration: values.narration || null,
                    lines: values.lines,
                  },
                },
                { onSuccess: () => setEditVoucher(null) },
              )
            }}
          />
        ) : null}

        {editVoucher && !editingJournal ? (
          <VoucherFormDialog
            key={editVoucher.id}
            onOpenChange={(open) => {
              if (!open && !updateVoucher.isPending) setEditVoucher(null)
            }}
            title={`Edit Voucher #${editVoucher.voucherNo}`}
            description="Update the journal entry details. The date must stay within its financial year."
            submitLabel="Save changes"
            debitLabel={editingExpense ? 'Expenses' : 'Debit ledger'}
            creditLabel={editingExpense ? 'Mode of payment' : 'Credit ledger'}
            debitPlaceholder={editingExpense ? 'Select expense' : 'Select debit ledger'}
            creditPlaceholder={editingExpense ? 'Select mode of payment' : 'Select credit ledger'}
            debitLedgerOptions={editingExpense ? editExpenseOptions : editLedgerOptions}
            creditLedgerOptions={editingExpense ? editCashBankOptions : editLedgerOptions}
            initialValues={{
              date: parseDateKey(editVoucher.date),
              debitLedgerId: editVoucher.debitLedgerId,
              creditLedgerId: editVoucher.creditLedgerId,
              amount: String(editVoucher.amount),
              narration: editVoucher.narration,
            }}
            isPending={updateVoucher.isPending}
            onSubmit={(values) => {
              updateVoucher.mutate(
                {
                  voucherId: editVoucher.id,
                  input: {
                    voucherDate: values.date,
                    debitLedgerId: values.debitLedgerId,
                    creditLedgerId: values.creditLedgerId,
                    amount: values.amount,
                    narration: values.narration || null,
                  },
                },
                { onSuccess: () => setEditVoucher(null) },
              )
            }}
          />
        ) : null}

        {cancelTarget ? (
          <CancelVoucherDialog
            key={cancelTarget.id}
            onOpenChange={(open) => {
              if (!open && !cancelVoucher.isPending) setCancelTarget(null)
            }}
            voucher={cancelTarget}
            isPending={cancelVoucher.isPending}
            onConfirm={() => {
              cancelVoucher.mutate(cancelTarget.id, {
                onSuccess: () => setCancelTarget(null),
              })
            }}
          />
        ) : null}
      </div>
    </MotionConfig>
  )
}
