import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ClipboardListIcon,
  FileTextIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  PlusIcon,
  ScaleIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  TruckIcon,
  WarehouseIcon,
  XIcon,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from 'motion/react'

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
import {
  Select,
  SelectContent,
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
import {
  DEFAULT_SHED_DAYBOOK_LIST_QUERY,
  isShedDaybookSearchBy,
  isShedDaybookSort,
  isShedDaybookType,
  shedDaybookSearchByOptions,
  shedDaybookSortOptions,
  shedDaybookTypeOptions,
  type ShedDaybookListQuery,
  type ShedDaybookSearchBy,
  type ShedDaybookSort,
  type ShedDaybookType,
} from '@/features/shed-daybook/types'
import { cn } from '@/lib/utils'
import { useFacilityProfile } from '@/features/settings/hooks/use-facility-profile'
import { useSessionStore } from '@/stores/session-store'

const SEARCH_DEBOUNCE_MS = 400

const tapSpring = { type: 'spring' as const, stiffness: 500, damping: 34, mass: 0.4 }
const indicatorSpring = { type: 'spring' as const, stiffness: 420, damping: 34 }

type CreateRoute =
  | '/shed/new'
  | '/shed/direct-new'
  | '/shed/grading-new'
  | '/shed/dispatch-new'
  | '/shed/receiving-new'
  | '/shed/trading-dispatch-new'

function createActionsFor(potatoTradingEnabled: boolean): {
  label: string
  icon: LucideIcon
  to: CreateRoute
  variant?: 'default' | 'secondary' | 'outline'
}[] {
  return [
    { label: 'Storage to Shed', icon: WarehouseIcon, to: '/shed/new', variant: 'default' },
    ...(potatoTradingEnabled
      ? [
          {
            label: 'Receiving',
            icon: ClipboardListIcon,
            to: '/shed/receiving-new' as const,
            variant: 'secondary' as const,
          },
        ]
      : [
          {
            label: 'Direct Entry',
            icon: ClipboardListIcon,
            to: '/shed/direct-new' as const,
            variant: 'secondary' as const,
          },
        ]),
    {
      label: 'Grading',
      icon: ScaleIcon,
      to: '/shed/grading-new',
      variant: 'secondary',
    },
    {
      label: 'Dispatch',
      icon: TruckIcon,
      to: '/shed/dispatch-new',
      variant: 'outline',
    },
    ...(potatoTradingEnabled
      ? [
          {
            label: 'Trading dispatch',
            icon: TruckIcon,
            to: '/shed/trading-dispatch-new' as const,
            variant: 'outline' as const,
          },
        ]
      : []),
  ]
}

const moreActions: {
  label: string
  icon: LucideIcon
  to?: '/shed/edit-history'
}[] = [
  { label: 'Get Reports', icon: FileTextIcon },
  { label: 'Shed edit history', icon: HistoryIcon, to: '/shed/edit-history' },
]

const DEFAULT_SEARCH_BY = DEFAULT_SHED_DAYBOOK_LIST_QUERY.searchBy
const DEFAULT_SORT = DEFAULT_SHED_DAYBOOK_LIST_QUERY.sort
const DEFAULT_TYPE = DEFAULT_SHED_DAYBOOK_LIST_QUERY.type

function useScrollingDown() {
  const [down, setDown] = useState(false)

  useEffect(() => {
    let lastY = window.scrollY
    function onScroll() {
      const y = window.scrollY
      const delta = y - lastY
      if (Math.abs(delta) < 8) return
      setDown(delta > 0 && y > 80)
      lastY = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return down
}

function OptionChip({
  selected,
  indicatorId,
  onSelect,
  children,
}: {
  selected: boolean
  indicatorId: string
  onSelect: () => void
  children: ReactNode
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      whileTap={{ scale: 0.98 }}
      transition={tapSpring}
      className={cn(
        'relative flex min-h-11 items-center justify-center rounded-2xl border px-3 text-center text-sm font-medium',
        selected ? 'border-primary/30 text-primary' : 'border-border text-foreground',
      )}
    >
      {selected ? (
        <motion.span
          layoutId={indicatorId}
          className="bg-primary/10 absolute inset-0 rounded-[inherit]"
          transition={indicatorSpring}
        />
      ) : null}
      <span className="relative">{children}</span>
    </motion.button>
  )
}

function ActiveChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <motion.button
      layout
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter: ${label}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={tapSpring}
      className="bg-primary/10 text-primary flex h-8 shrink-0 items-center gap-1 rounded-full pr-2 pl-3 text-xs font-medium"
    >
      {label}
      <XIcon className="size-3.5" />
    </motion.button>
  )
}

export function ShedDaybookFilters({
  listQuery,
  onListQueryChange,
}: {
  listQuery: ShedDaybookListQuery
  onListQueryChange: (patch: Partial<ShedDaybookListQuery>) => void
}) {
  const { searchBy, q: query, sort: sortBy, type } = listQuery
  const [sheetOpen, setSheetOpen] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [draftSort, setDraftSort] = useState<ShedDaybookSort>(sortBy)
  const [draftSearchBy, setDraftSearchBy] = useState<ShedDaybookSearchBy>(searchBy)
  const [draftType, setDraftType] = useState<ShedDaybookType>(type)
  const [draftQ, setDraftQ] = useState(query)

  const searchRef = useRef<HTMLInputElement>(null)
  const organizationId = useSessionStore((state) => state.activeOrganizationId)
  const profileQuery = useFacilityProfile(organizationId)
  const createActions = createActionsFor(profileQuery.data?.potatoTradingEnabled ?? false)
  const scrollingDown = useScrollingDown()

  const placeholder =
    shedDaybookSearchByOptions.find((option) => option.value === searchBy)?.placeholder ??
    'Search shed entries'

  const sortActive = sortBy !== DEFAULT_SORT
  const searchByActive = searchBy !== DEFAULT_SEARCH_BY
  const typeActive = type !== DEFAULT_TYPE
  const filtersCount = Number(sortActive) + Number(searchByActive) + Number(typeActive)
  const draftDirty =
    draftSort !== DEFAULT_SORT || draftSearchBy !== DEFAULT_SEARCH_BY || draftType !== DEFAULT_TYPE

  const fabExtended = !actionsOpen && !scrollingDown

  useEffect(() => {
    setDraftQ(query)
  }, [query])

  useEffect(() => {
    if (draftQ === query) return
    const timeout = window.setTimeout(() => {
      onListQueryChange({ q: draftQ })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timeout)
  }, [draftQ, query, onListQueryChange])

  useEffect(() => {
    if (!actionsOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setActionsOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [actionsOpen])

  function openFilters() {
    setDraftSort(sortBy)
    setDraftSearchBy(searchBy)
    setDraftType(type)
    setActionsOpen(false)
    setSheetOpen(true)
  }

  function applyFilters() {
    onListQueryChange({
      sort: draftSort,
      searchBy: draftSearchBy,
      type: draftType,
    })
    setSheetOpen(false)
  }

  function resetDraft() {
    setDraftSort(DEFAULT_SORT)
    setDraftSearchBy(DEFAULT_SEARCH_BY)
    setDraftType(DEFAULT_TYPE)
    onListQueryChange({
      sort: DEFAULT_SORT,
      searchBy: DEFAULT_SEARCH_BY,
      type: DEFAULT_TYPE,
    })
  }

  function clearQuery() {
    setDraftQ('')
    if (query !== '') onListQueryChange({ q: '' })
    searchRef.current?.focus()
  }

  function flushQuery() {
    if (draftQ !== query) onListQueryChange({ q: draftQ })
  }

  function setSearchBy(value: ShedDaybookSearchBy) {
    onListQueryChange({ searchBy: value })
  }

  function setSortBy(value: ShedDaybookSort) {
    onListQueryChange({ sort: value })
  }

  function setType(value: ShedDaybookType) {
    onListQueryChange({ type: value })
  }

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      flushQuery()
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-background/90 sticky top-0 z-30 flex flex-col gap-2 pb-2 font-sans backdrop-blur-md md:hidden">
        <div className="flex items-center gap-2">
          <InputGroup className="h-11 min-w-0 flex-1 rounded-2xl">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="text-base"
              placeholder={placeholder}
              aria-label={placeholder}
              value={draftQ}
              onChange={(event) => setDraftQ(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
            {draftQ ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label="Clear search"
                  onClick={clearQuery}
                >
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="relative size-11 shrink-0 rounded-2xl"
            aria-label={
              filtersCount ? `Filter and sort, ${filtersCount} active` : 'Filter and sort'
            }
            aria-expanded={sheetOpen}
            onClick={openFilters}
          >
            <SlidersHorizontalIcon />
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
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {moreActions.map((action) => {
                const Icon = action.icon
                return action.to ? (
                  <DropdownMenuItem
                    key={action.label}
                    className="min-h-11 text-sm"
                    render={<Link to={action.to} />}
                  >
                    <Icon />
                    {action.label}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem key={action.label} className="min-h-11 text-sm">
                    <Icon />
                    {action.label}
                  </DropdownMenuItem>
                )
              })}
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
              <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  {typeActive ? (
                    <ActiveChip
                      key="type"
                      label={
                        shedDaybookTypeOptions.find((option) => option.value === type)?.label ??
                        type
                      }
                      onRemove={() => setType(DEFAULT_TYPE)}
                    />
                  ) : null}
                  {sortActive ? (
                    <ActiveChip
                      key="sort"
                      label={
                        shedDaybookSortOptions.find((o) => o.value === sortBy)?.label ?? sortBy
                      }
                      onRemove={() => setSortBy(DEFAULT_SORT)}
                    />
                  ) : null}
                  {searchByActive ? (
                    <ActiveChip
                      key="searchBy"
                      label={`Search: ${shedDaybookSearchByOptions.find((o) => o.value === searchBy)?.label ?? searchBy}`}
                      onRemove={() => setSearchBy(DEFAULT_SEARCH_BY)}
                    />
                  ) : null}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="border-border bg-card text-card-foreground hidden overflow-hidden rounded-xl border shadow-sm md:block">
        <div className="p-3 sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <InputGroup className="order-1 min-w-0 sm:order-2 sm:flex-1">
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={placeholder}
                aria-label={placeholder}
                value={draftQ}
                onChange={(event) => setDraftQ(event.target.value)}
                onKeyDown={onSearchKeyDown}
              />
              {draftQ ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Clear search"
                    onClick={clearQuery}
                  >
                    <XIcon />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>

            <Select
              items={[...shedDaybookSearchByOptions]}
              value={searchBy}
              onValueChange={(value) => {
                if (isShedDaybookSearchBy(value)) setSearchBy(value)
              }}
            >
              <SelectTrigger className="order-2 w-full min-w-0 sm:order-1 sm:w-40">
                <SelectValue placeholder="Search by" />
              </SelectTrigger>
              <SelectContent align="start">
                {shedDaybookSearchByOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Separator />

        <div className="bg-muted/20 flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between lg:p-4">
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select
              items={[...shedDaybookSortOptions]}
              value={sortBy}
              onValueChange={(value) => {
                if (isShedDaybookSort(value)) setSortBy(value)
              }}
            >
              <SelectTrigger className="w-full min-w-0 sm:w-40">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent align="start">
                {shedDaybookSortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              items={[...shedDaybookTypeOptions]}
              value={type}
              onValueChange={(value) => {
                if (isShedDaybookType(value)) setType(value)
              }}
            >
              <SelectTrigger className="w-full min-w-0 sm:w-44">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent align="start">
                {shedDaybookTypeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {createActions.map((action) => {
              const Icon = action.icon
              return (
                <Button
                  key={action.to}
                  nativeButton={false}
                  render={<Link to={action.to} />}
                  variant={action.variant ?? 'default'}
                  className="w-full min-w-0 sm:w-auto"
                >
                  <Icon />
                  <span className="truncate">{action.label}</span>
                </Button>
              )
            })}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="justify-self-end sm:justify-self-auto"
                    aria-label="More actions"
                  />
                }
              >
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {moreActions.map((action) =>
                  action.to ? (
                    <DropdownMenuItem
                      key={action.label}
                      render={<Link to={action.to} />}
                    >
                      <action.icon />
                      {action.label}
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem key={action.label}>
                      <action.icon />
                      {action.label}
                    </DropdownMenuItem>
                  ),
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[85dvh] overflow-hidden rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] font-sans"
        >
          <div
            aria-hidden
            className="bg-muted-foreground/30 mx-auto mb-2 h-1 w-10 shrink-0 rounded-full"
          />
          <SheetHeader className="shrink-0 px-3 pt-1 pb-2">
            <SheetTitle>Filter and sort</SheetTitle>
            <SheetDescription className="sr-only">
              Choose entry type, sort order, and what the search field matches.
            </SheetDescription>
          </SheetHeader>

          <LayoutGroup id="shed-daybook-filter-sheet">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3">
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm font-medium">Type</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {shedDaybookTypeOptions.map((option) => (
                    <OptionChip
                      key={option.value}
                      indicatorId="shed-daybook-type-indicator"
                      selected={draftType === option.value}
                      onSelect={() => setDraftType(option.value)}
                    >
                      {option.label}
                    </OptionChip>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-muted-foreground text-sm font-medium">Sort by</p>
                <div className="grid grid-cols-2 gap-2">
                  {shedDaybookSortOptions.map((option) => (
                    <OptionChip
                      key={option.value}
                      indicatorId="shed-daybook-sort-indicator"
                      selected={draftSort === option.value}
                      onSelect={() => setDraftSort(option.value)}
                    >
                      {option.label}
                    </OptionChip>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-muted-foreground text-sm font-medium">Search by</p>
                <div className="grid grid-cols-2 gap-2">
                  {shedDaybookSearchByOptions.map((option) => (
                    <OptionChip
                      key={option.value}
                      indicatorId="shed-daybook-search-indicator"
                      selected={draftSearchBy === option.value}
                      onSelect={() => setDraftSearchBy(option.value)}
                    >
                      {option.label}
                    </OptionChip>
                  ))}
                </div>
              </div>
            </div>
          </LayoutGroup>

          <div className="flex shrink-0 gap-2 px-3 pt-6">
            <Button
              type="button"
              variant="outline"
              className="h-12 flex-1 rounded-2xl"
              disabled={!draftDirty}
              onClick={resetDraft}
            >
              Reset
            </Button>
            <Button type="button" className="h-12 flex-[2] rounded-2xl" onClick={applyFilters}>
              Show results
            </Button>
          </div>
        </SheetContent>
      </Sheet>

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
        className="fixed right-4 z-40 flex flex-col items-end gap-3 font-sans md:hidden"
        style={{
          bottom: 'var(--mobile-tab-bar-clearance, 0px)',
        }}
      >
        <AnimatePresence>
          {actionsOpen
            ? createActions.map((action, index) => {
                const Icon = action.icon
                return (
                  <motion.div
                    key={action.label}
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{
                      ...tapSpring,
                      delay: (createActions.length - 1 - index) * 0.045,
                    }}
                  >
                    <Link
                      to={action.to}
                      className="flex items-center gap-3"
                      onClick={() => setActionsOpen(false)}
                    >
                      <span className="bg-popover text-popover-foreground ring-foreground/5 rounded-full px-3 py-2 text-sm font-medium shadow-lg ring-1">
                        {action.label}
                      </span>
                      <span className="bg-secondary text-secondary-foreground flex size-11 shrink-0 items-center justify-center rounded-full shadow-md">
                        <Icon className="size-5" />
                      </span>
                    </Link>
                  </motion.div>
                )
              })
            : null}
        </AnimatePresence>

        <motion.button
          type="button"
          aria-label={actionsOpen ? 'Close actions' : 'Create'}
          aria-expanded={actionsOpen}
          whileTap={{ scale: 0.94 }}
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
              {actionsOpen ? <XIcon className="size-6" /> : <PlusIcon className="size-6" />}
            </motion.span>
          </AnimatePresence>
          <AnimatePresence initial={false}>
            {fabExtended ? (
              <motion.span
                key="fab-label"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="overflow-hidden text-sm font-semibold whitespace-nowrap"
              />
            ) : null}
          </AnimatePresence>
        </motion.button>
      </div>
    </MotionConfig>
  )
}
