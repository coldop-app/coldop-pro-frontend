import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import {
  ArrowLeftRightIcon,
  ArrowRightFromLineIcon,
  ArrowUpFromLineIcon,
  FileTextIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  DEFAULT_DAYBOOK_LIST_QUERY,
  type DaybookListQuery,
  type DaybookSearchBy,
  type DaybookSort,
  type DaybookType,
} from "@/features/daybook/types"
import { cn } from "@/lib/utils"

/** Delay before committing search text to the list query / network. */
const SEARCH_DEBOUNCE_MS = 400

const tapSpring = { type: "spring" as const, stiffness: 500, damping: 34, mass: 0.4 }
const indicatorSpring = { type: "spring" as const, stiffness: 420, damping: 34 }

const searchByOptions = [
  { value: "gatePassNumber", label: "Gate Pass No", placeholder: "Enter gate pass number" },
  { value: "manualParchiNumber", label: "Manual Parchi", placeholder: "Enter manual parchi number" },
  { value: "marka", label: "Marka", placeholder: "Search incoming marka, e.g. 42/300" },
  { value: "remarks", label: "Remarks", placeholder: "Search in remarks" },
] as const

const sortOptions = [
  { value: "latest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
] as const

const typeOptions = [
  { value: "all", label: "All" },
  { value: "incoming", label: "Incoming" },
  { value: "outgoing", label: "Outgoing" },
] as const

const createActions: {
  label: string
  icon: LucideIcon
  to?: "/incoming/new" | "/outgoing/new" | "/transfer/new"
}[] = [
  { label: "Add Incoming", icon: ArrowUpFromLineIcon, to: "/incoming/new" },
  { label: "Add Outgoing", icon: ArrowRightFromLineIcon, to: "/outgoing/new" },
  { label: "Transfer stock", icon: ArrowLeftRightIcon, to: "/transfer/new" },
]

const moreActions: {
  label: string
  icon: LucideIcon
  to?: "/incoming/edit-history" | "/outgoing/edit-history"
}[] = [
  { label: "Get Reports", icon: FileTextIcon },
  { label: "Incoming edit history", icon: HistoryIcon, to: "/incoming/edit-history" },
  { label: "Outgoing edit history", icon: HistoryIcon, to: "/outgoing/edit-history" },
]

const DEFAULT_SEARCH_BY = DEFAULT_DAYBOOK_LIST_QUERY.searchBy
const DEFAULT_SORT = DEFAULT_DAYBOOK_LIST_QUERY.sort
const DEFAULT_TYPE = DEFAULT_DAYBOOK_LIST_QUERY.type

function isSearchBy(value: string | null): value is DaybookSearchBy {
  return searchByOptions.some((option) => option.value === value)
}

function isSortBy(value: string | null): value is DaybookSort {
  return sortOptions.some((option) => option.value === value)
}

function isGatePassType(value: string | null): value is DaybookType {
  return typeOptions.some((option) => option.value === value)
}

/** True while the user is scrolling down the page, false when scrolling up or near the top. */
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
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return down
}

/** Bordered option used inside the filter sheet. */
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
        "relative flex min-h-11 items-center justify-center rounded-2xl border px-3 text-center text-sm font-medium",
        selected ? "border-primary/30 text-primary" : "border-border text-foreground",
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

/** Removable summary of a non-default filter. */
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

export function DaybookFilters({
  listQuery,
  onListQueryChange,
}: {
  listQuery: DaybookListQuery
  onListQueryChange: (patch: Partial<DaybookListQuery>) => void
}) {
  const { searchBy, q: query, sort: sortBy, type } = listQuery
  const [sheetOpen, setSheetOpen] = useState(false)
  const [actionsOpen, setActionsOpen] = useState(false)
  const [draftSort, setDraftSort] = useState<DaybookSort>(sortBy)
  const [draftSearchBy, setDraftSearchBy] = useState<DaybookSearchBy>(searchBy)
  const [draftType, setDraftType] = useState<DaybookType>(type)
  const [draftQ, setDraftQ] = useState(query)

  const searchRef = useRef<HTMLInputElement>(null)
  const scrollingDown = useScrollingDown()

  const placeholder =
    searchByOptions.find((option) => option.value === searchBy)?.placeholder ??
    "Search gate passes"

  const sortActive = sortBy !== DEFAULT_SORT
  const searchByActive = searchBy !== DEFAULT_SEARCH_BY
  const typeActive = type !== DEFAULT_TYPE
  const filtersCount = Number(sortActive) + Number(searchByActive) + Number(typeActive)
  const draftDirty =
    draftSort !== DEFAULT_SORT || draftSearchBy !== DEFAULT_SEARCH_BY || draftType !== DEFAULT_TYPE

  const fabExtended = !actionsOpen && !scrollingDown

  // Keep the input in sync when the parent clears / replaces `q`.
  useEffect(() => {
    setDraftQ(query)
  }, [query])

  // Debounce commits so typing does not hit the network on every keystroke.
  // Clear / Enter flush immediately and cancel any pending commit via cleanup.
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
      if (event.key === "Escape") setActionsOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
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
    setDraftQ("")
    if (query !== "") onListQueryChange({ q: "" })
    searchRef.current?.focus()
  }

  function flushQuery() {
    if (draftQ !== query) onListQueryChange({ q: draftQ })
  }

  function setSearchBy(value: DaybookSearchBy) {
    onListQueryChange({ searchBy: value })
  }

  function setSortBy(value: DaybookSort) {
    onListQueryChange({ sort: value })
  }

  function setType(value: DaybookType) {
    onListQueryChange({ type: value })
  }

  function onSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault()
      flushQuery()
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      {/* ───────────── Mobile toolbar ───────────── */}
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
              filtersCount ? `Filter and sort, ${filtersCount} active` : "Filter and sort"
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
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  {typeActive ? (
                    <ActiveChip
                      key="type"
                      label={typeOptions.find((option) => option.value === type)?.label ?? type}
                      onRemove={() => setType(DEFAULT_TYPE)}
                    />
                  ) : null}
                  {sortActive ? (
                    <ActiveChip
                      key="sort"
                      label={sortOptions.find((o) => o.value === sortBy)?.label ?? sortBy}
                      onRemove={() => setSortBy(DEFAULT_SORT)}
                    />
                  ) : null}
                  {searchByActive ? (
                    <ActiveChip
                      key="searchBy"
                      label={`Search: ${searchByOptions.find((o) => o.value === searchBy)?.label ?? searchBy}`}
                      onRemove={() => setSearchBy(DEFAULT_SEARCH_BY)}
                    />
                  ) : null}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* ───────────── Desktop toolbar (unchanged) ───────────── */}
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
              items={searchByOptions}
              value={searchBy}
              onValueChange={(value) => {
                if (isSearchBy(value)) setSearchBy(value)
              }}
            >
              <SelectTrigger className="order-2 w-full min-w-0 sm:order-1 sm:w-40">
                <SelectValue placeholder="Search by" />
              </SelectTrigger>
              <SelectContent align="start">
                {searchByOptions.map((option) => (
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
              items={sortOptions}
              value={sortBy}
              onValueChange={(value) => {
                if (isSortBy(value)) setSortBy(value)
              }}
            >
              <SelectTrigger className="w-full min-w-0 sm:w-40">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent align="start">
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              items={typeOptions}
              value={type}
              onValueChange={(value) => {
                if (isGatePassType(value)) setType(value)
              }}
            >
              <SelectTrigger className="w-full min-w-0 sm:w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent align="start">
                {typeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <Button
              nativeButton={false}
              render={<Link to="/incoming/new" />}
              className="w-full min-w-0 sm:w-auto"
            >
              <ArrowUpFromLineIcon />
              <span className="truncate">Add Incoming</span>
            </Button>
            <Button
              nativeButton={false}
              render={<Link to="/outgoing/new" />}
              variant="secondary"
              className="w-full min-w-0 sm:w-auto"
            >
              <ArrowRightFromLineIcon />
              <span className="truncate">Add Outgoing</span>
            </Button>
            <Button
              nativeButton={false}
              render={<Link to="/transfer/new" />}
              variant="outline"
              className="w-full min-w-0 sm:w-auto"
            >
              <ArrowLeftRightIcon />
              <span className="truncate">Transfer stock</span>
            </Button>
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

      {/* ───────────── Filter & sort sheet (mobile) ───────────── */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[85dvh] overflow-hidden rounded-t-3xl px-3 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] font-sans"
        >
          <div aria-hidden className="bg-muted-foreground/30 mx-auto mb-2 h-1 w-10 shrink-0 rounded-full" />
          <SheetHeader className="shrink-0 px-3 pt-1 pb-2">
            <SheetTitle>Filter and sort</SheetTitle>
            <SheetDescription className="sr-only">
              Choose gate pass type, sort order, and what the search field matches.
            </SheetDescription>
          </SheetHeader>

          <LayoutGroup id="daybook-filter-sheet">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3">
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm font-medium">Type</p>
                <div className="grid grid-cols-3 gap-2">
                  {typeOptions.map((option) => (
                    <OptionChip
                      key={option.value}
                      indicatorId="daybook-type-indicator"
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
                  {sortOptions.map((option) => (
                    <OptionChip
                      key={option.value}
                      indicatorId="daybook-sort-indicator"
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
                  {searchByOptions.map((option) => (
                    <OptionChip
                      key={option.value}
                      indicatorId="daybook-search-indicator"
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

      {/* ───────────── Create menu + extended FAB (mobile) ───────────── */}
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
          bottom: "var(--mobile-tab-bar-clearance, 0px)",
        }}
      >
        <AnimatePresence>
          {actionsOpen
            ? createActions.map((action, index) => {
                const Icon = action.icon
                const row = (
                  <>
                    <span className="bg-popover text-popover-foreground ring-foreground/5 rounded-full px-3 py-2 text-sm font-medium shadow-lg ring-1">
                      {action.label}
                    </span>
                    <span className="bg-secondary text-secondary-foreground flex size-11 shrink-0 items-center justify-center rounded-full shadow-md">
                      <Icon className="size-5" />
                    </span>
                  </>
                )
                const motionProps = {
                  initial: { opacity: 0, y: 12, scale: 0.96 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  exit: { opacity: 0, y: 8, scale: 0.96 },
                  transition: {
                    ...tapSpring,
                    delay: (createActions.length - 1 - index) * 0.045,
                  },
                }

                if (action.to) {
                  return (
                    <motion.div key={action.label} {...motionProps}>
                      <Link
                        to={action.to}
                        className="flex items-center gap-3"
                        onClick={() => setActionsOpen(false)}
                      >
                        {row}
                      </Link>
                    </motion.div>
                  )
                }

                return (
                  <motion.button
                    key={action.label}
                    type="button"
                    className="flex items-center gap-3"
                    onClick={() => setActionsOpen(false)}
                    {...motionProps}
                  >
                    {row}
                  </motion.button>
                )
              })
            : null}
        </AnimatePresence>

        <motion.button
          type="button"
          aria-label={actionsOpen ? "Close actions" : "Create"}
          aria-expanded={actionsOpen}
          whileTap={{ scale: 0.94 }}
          transition={tapSpring}
          onClick={() => setActionsOpen((open) => !open)}
          className="bg-primary text-primary-foreground flex h-14 min-w-14 items-center justify-center rounded-full px-4 shadow-lg"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={actionsOpen ? "close" : "open"}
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
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="overflow-hidden text-sm font-semibold whitespace-nowrap"
              >
              </motion.span>
            ) : null}
          </AnimatePresence>
        </motion.button>
      </div>
    </MotionConfig>
  )
}