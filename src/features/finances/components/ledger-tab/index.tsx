import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { AnimatePresence, motion, MotionConfig } from 'motion/react'

import { DatePickerInput } from '@/components/date-picker'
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import { ledgersQueryKey } from '@/features/finances/hooks/query-keys'
import { useLedgerChart } from '@/features/finances/hooks/use-ledger-groups'
import {
  useCreateLedger,
  useDeleteLedger,
  useUpdateLedger,
} from '@/features/finances/hooks/use-ledger-mutations'
import { useLedgers } from '@/features/finances/hooks/use-ledgers'
import {
  canDeleteLedger,
  canEditLedgerClassification,
  canEditLedgerName,
} from '@/features/finances/mappers/map-ledger'
import { LEDGER_TYPES } from '@/features/finances/shared/constants'
import {
  formatDateKey,
  parseDateKey,
  timestampToDateKey,
  toDateKey,
} from '@/features/finances/shared/date-keys'
import type { Ledger, LedgerFilters, LedgerType } from '@/features/finances/types'
import { pressScaleCompact, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

import { DataTable } from './data-table'
import { DeleteLedgerDialog } from './delete-ledger-dialog'
import { LedgerFormDialog } from './ledger-form-dialog'
import { LedgerMobileList } from './ledger-mobile-list'

const typeSelectItems = [
  { label: 'All types', value: 'all' },
  ...LEDGER_TYPES.map((type) => ({ label: type, value: type })),
]

function buildFilters(from?: Date, to?: Date, type?: LedgerType | ''): LedgerFilters {
  return {
    ...(from ? { from: toDateKey(from) } : {}),
    ...(to ? { to: toDateKey(to) } : {}),
    ...(type ? { type } : {}),
  }
}

function TypeSelect({
  value,
  onChange,
  className,
}: {
  value: LedgerType | ''
  onChange: (value: LedgerType | '') => void
  className?: string
}) {
  return (
    <Select
      value={value || 'all'}
      onValueChange={(next) => onChange(next && next !== 'all' ? (next as LedgerType) : '')}
      items={typeSelectItems}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder="All types" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {typeSelectItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

export function LedgerTab() {
  const { organizationId, period, readOnly } = useFinancesContext()
  const queryClient = useQueryClient()
  const { data: ledgers } = useLedgers(organizationId)
  const { data: chart } = useLedgerChart(organizationId)
  const createLedger = useCreateLedger(organizationId)
  const updateLedger = useUpdateLedger(organizationId)
  const deleteLedgerMutation = useDeleteLedger(organizationId)
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [editLedger, setEditLedger] = useState<Ledger | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Ledger | null>(null)
  const [fromDate, setFromDate] = useState<Date | undefined>()
  const [toDate, setToDate] = useState<Date | undefined>()
  const [typeDraft, setTypeDraft] = useState<LedgerType | ''>('')
  const [appliedFilters, setAppliedFilters] = useState<LedgerFilters>({})
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [draftFrom, setDraftFrom] = useState<Date | undefined>()
  const [draftTo, setDraftTo] = useState<Date | undefined>()
  const [draftType, setDraftType] = useState<LedgerType | ''>('')
  const searchRef = useRef<HTMLInputElement>(null)

  const filteredLedgers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return ledgers.filter((ledger) => {
      if (appliedFilters.type && ledger.type !== appliedFilters.type) return false
      if (appliedFilters.from || appliedFilters.to) {
        const createdKey = timestampToDateKey(ledger.createdAt)
        if (!createdKey) return false
        if (appliedFilters.from && createdKey < appliedFilters.from) return false
        if (appliedFilters.to && createdKey > appliedFilters.to) return false
      }
      if (
        q &&
        ![ledger.name, ledger.type, ledger.subType, ledger.category]
          .join(' ')
          .toLowerCase()
          .includes(q)
      ) {
        return false
      }
      return true
    })
  }, [appliedFilters, ledgers, search])

  const resetKey = `${search}|${JSON.stringify(appliedFilters)}`
  const hasDraftFilters = Boolean(fromDate || toDate || typeDraft)
  const hasAppliedFilters = Boolean(
    appliedFilters.from || appliedFilters.to || appliedFilters.type,
  )
  const filtersCount =
    Number(Boolean(appliedFilters.from)) +
    Number(Boolean(appliedFilters.to)) +
    Number(Boolean(appliedFilters.type))
  const draftDirty = Boolean(draftFrom || draftTo || draftType)
  const countLabel = `${filteredLedgers.length} ledger${filteredLedgers.length === 1 ? '' : 's'}`

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      await queryClient.invalidateQueries({ queryKey: ledgersQueryKey(organizationId) })
      toast.add({ type: 'success', title: 'Ledgers refreshed' })
    } finally {
      setIsRefreshing(false)
    }
  }

  function openFilters() {
    setDraftFrom(parseDateKey(appliedFilters.from) ?? fromDate)
    setDraftTo(parseDateKey(appliedFilters.to) ?? toDate)
    setDraftType(appliedFilters.type ?? typeDraft)
    setSheetOpen(true)
  }

  function applySheetFilters() {
    setFromDate(draftFrom)
    setToDate(draftTo)
    setTypeDraft(draftType)
    setAppliedFilters(buildFilters(draftFrom, draftTo, draftType))
    setSheetOpen(false)
  }

  function resetFilters() {
    setDraftFrom(undefined)
    setDraftTo(undefined)
    setDraftType('')
    setFromDate(undefined)
    setToDate(undefined)
    setTypeDraft('')
    setAppliedFilters({})
  }

  function clearAppliedKey(key: keyof LedgerFilters) {
    const next = { ...appliedFilters }
    delete next[key]
    setAppliedFilters(next)
    if (key === 'from') setFromDate(undefined)
    if (key === 'to') setToDate(undefined)
    if (key === 'type') setTypeDraft('')
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex w-full min-w-0 flex-col gap-3">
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
                placeholder="Search ledgers…"
                aria-label="Search ledgers"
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
              aria-label={filtersCount ? `Filter ledgers, ${filtersCount} active` : 'Filter ledgers'}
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
                    {appliedFilters.type ? (
                      <ActiveFilterChip
                        key="type"
                        label={appliedFilters.type}
                        onRemove={() => clearAppliedKey('type')}
                      />
                    ) : null}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <p className="text-muted-foreground px-0.5 text-xs font-medium">{countLabel}</p>
        </div>

        <Item variant="outline" size="xs" className="bg-card hidden md:flex md:gap-3.5 md:px-3.5 md:py-3">
          <ItemMedia variant="icon" className="bg-primary/10 text-primary size-6 rounded-lg md:size-8">
            <BookOpen />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{countLabel}</ItemTitle>
          </ItemContent>
          <ItemActions>
            <Button
              variant="outline"
              size="sm"
              type="button"
              disabled={isRefreshing}
              onClick={handleRefresh}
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
                placeholder="Search ledgers…"
                inputMode="search"
                aria-label="Search ledgers"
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
                  id="ledgers-from"
                  placeholder="Created from"
                  value={fromDate}
                  onChange={setFromDate}
                  className="min-w-0 sm:w-38"
                />
                <DatePickerInput
                  id="ledgers-to"
                  placeholder="Created to"
                  value={toDate}
                  onChange={setToDate}
                  className="min-w-0 sm:w-38"
                />
              </div>

              <TypeSelect value={typeDraft} onChange={setTypeDraft} className="w-full sm:w-44" />

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={!hasDraftFilters && !hasAppliedFilters}
                  onClick={() => setAppliedFilters(buildFilters(fromDate, toDate, typeDraft))}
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
              <Button type="button" className="w-full sm:w-auto" onClick={() => setAddOpen(true)}>
                <Plus />
                Add Ledger
              </Button>
            )}
          </div>
        </div>

        <div className="md:hidden">
          <LedgerMobileList
            key={resetKey}
            data={filteredLedgers}
            period={period}
            onEdit={setEditLedger}
            onDelete={setDeleteTarget}
          />
        </div>

        <div className="hidden md:block">
          <DataTable
            data={filteredLedgers}
            resetKey={resetKey}
            period={period}
            onEdit={setEditLedger}
            onDelete={setDeleteTarget}
          />
        </div>

        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="max-h-[85dvh] overflow-hidden rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div aria-hidden className="bg-muted-foreground/30 mx-auto mb-2 h-1 w-10 shrink-0 rounded-full" />
            <SheetHeader className="shrink-0 px-3 pt-1 pb-2">
              <SheetTitle>Filter ledgers</SheetTitle>
              <SheetDescription className="sr-only">
                Filter by created date range and ledger type.
              </SheetDescription>
            </SheetHeader>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3">
              <div className="grid grid-cols-2 gap-2">
                <DatePickerInput
                  id="ledgers-sheet-from"
                  placeholder="Created from"
                  value={draftFrom}
                  onChange={setDraftFrom}
                />
                <DatePickerInput
                  id="ledgers-sheet-to"
                  placeholder="Created to"
                  value={draftTo}
                  onChange={setDraftTo}
                />
              </div>
              <TypeSelect value={draftType} onChange={setDraftType} className="w-full" />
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

        {readOnly ? null : (
          <div
            data-motion-press=""
            className="fixed right-4 z-40 select-none md:hidden"
            style={{ bottom: 'var(--mobile-tab-bar-clearance, 0px)' }}
          >
            <motion.button
              type="button"
              aria-label="Add ledger"
              whileTap={{ scale: pressScaleCompact }}
              transition={tapSpring}
              onClick={() => setAddOpen(true)}
              className="bg-primary text-primary-foreground flex h-14 min-w-14 items-center justify-center rounded-full px-4 shadow-lg"
            >
              <Plus className="size-6" />
            </motion.button>
          </div>
        )}

        {addOpen ? (
          <LedgerFormDialog
            onOpenChange={(open) => {
              if (!open && !createLedger.isPending) setAddOpen(false)
            }}
            mode="add"
            chart={chart}
            isPending={createLedger.isPending}
            onSubmit={(values) => {
              createLedger.mutate(values, { onSuccess: () => setAddOpen(false) })
            }}
          />
        ) : null}

        {editLedger ? (
          <LedgerFormDialog
            key={editLedger.id}
            onOpenChange={(open) => {
              if (!open && !updateLedger.isPending) setEditLedger(null)
            }}
            mode="edit"
            ledger={editLedger}
            chart={chart}
            nameEditable={canEditLedgerName(editLedger)}
            classificationEditable={canEditLedgerClassification(editLedger)}
            isPending={updateLedger.isPending}
            onSubmit={(values) => {
              updateLedger.mutate(
                {
                  ledgerId: editLedger.id,
                  input: {
                    ...(canEditLedgerName(editLedger) && values.name !== editLedger.name
                      ? { name: values.name }
                      : {}),
                    ...(canEditLedgerClassification(editLedger)
                      ? {
                          type: values.type,
                          subType: values.subType,
                          category: values.category,
                        }
                      : {}),
                    openingBalance: values.openingBalance,
                  },
                },
                { onSuccess: () => setEditLedger(null) },
              )
            }}
          />
        ) : null}

        {deleteTarget ? (
          <DeleteLedgerDialog
            key={deleteTarget.id}
            onOpenChange={(open) => {
              if (!open && !deleteLedgerMutation.isPending) setDeleteTarget(null)
            }}
            ledger={deleteTarget}
            isPending={deleteLedgerMutation.isPending}
            onConfirm={() => {
              if (!canDeleteLedger(deleteTarget)) return
              deleteLedgerMutation.mutate(deleteTarget.id, {
                onSuccess: () => setDeleteTarget(null),
              })
            }}
          />
        ) : null}
      </div>
    </MotionConfig>
  )
}
