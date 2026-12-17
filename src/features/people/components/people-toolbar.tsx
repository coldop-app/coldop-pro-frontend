import { useRef, useState, type ReactNode } from "react"
import { ArrowUpDownIcon, PlusIcon, SearchIcon, XIcon, type LucideIcon } from "lucide-react"
import { motion, MotionConfig } from "motion/react"

import { Button } from "@/components/ui/button"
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
import { tapSpring } from "@/lib/motion"
import { cn } from "@/lib/utils"

const indicatorSpring = { type: "spring" as const, stiffness: 420, damping: 34 }

export type PeopleSortOption = {
  value: string
  label: string
}

function isSortValue(
  value: string | null,
  options: readonly PeopleSortOption[],
): value is string {
  return value != null && options.some((option) => option.value === value)
}

function SortChip({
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
        "relative flex min-h-11 w-full items-center justify-center rounded-2xl border px-3 text-center text-sm font-medium",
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

function SearchField({
  query,
  onQueryChange,
  inputClassName,
}: {
  query: string
  onQueryChange: (value: string) => void
  inputClassName?: string
}) {
  const searchRef = useRef<HTMLInputElement>(null)

  function clearQuery() {
    onQueryChange("")
    searchRef.current?.focus()
  }

  return (
    <InputGroup className="h-11 min-w-0 flex-1 rounded-2xl md:h-9 md:rounded-4xl">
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
        className={inputClassName}
        placeholder="Search by name"
        aria-label="Search by name"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {query ? (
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
  )
}

export function PeopleToolbar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  sortOptions,
  defaultSort,
  addLabel,
  addIcon: AddIcon = PlusIcon,
  sortGroupId,
  onAdd,
  onAddIntent,
}: {
  query: string
  onQueryChange: (value: string) => void
  sort: string
  onSortChange: (value: string) => void
  sortOptions: readonly PeopleSortOption[]
  defaultSort: string
  addLabel: string
  addIcon?: LucideIcon
  sortGroupId: string
  onAdd: () => void
  /** Prefetch / warm work before click (hover, pointer down). */
  onAddIntent?: () => void
}) {
  const [sheetOpen, setSheetOpen] = useState(false)
  const sortActive = sort !== defaultSort
  const currentSortLabel =
    sortOptions.find((option) => option.value === sort)?.label ?? "Sort"
  const indicatorId = `people-sort-${sortGroupId}`

  return (
    <MotionConfig reducedMotion="user">
      <div className="bg-background/90 sticky top-0 z-30 flex items-center gap-2 pb-2 font-sans backdrop-blur-md md:hidden">
        <SearchField query={query} onQueryChange={onQueryChange} inputClassName="text-base" />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="relative size-11 shrink-0 rounded-2xl"
          aria-label={sortActive ? `Sort, ${currentSortLabel}` : "Sort"}
          aria-expanded={sheetOpen}
          onClick={() => setSheetOpen(true)}
        >
          <ArrowUpDownIcon />
          {sortActive ? (
            <span className="bg-primary ring-background absolute -top-1 -right-1 size-2.5 rounded-full ring-2" />
          ) : null}
        </Button>
      </div>

      <div className="border-border bg-card text-card-foreground hidden overflow-hidden rounded-xl border shadow-sm md:block">
        <div className="p-3 md:p-4">
          <SearchField query={query} onQueryChange={onQueryChange} />
        </div>
        <Separator />
        <div className="bg-muted/20 flex items-center justify-between gap-3 p-3 md:p-4">
          <Select
            items={sortOptions}
            value={sort}
            onValueChange={(value) => {
              if (isSortValue(value, sortOptions)) onSortChange(value)
            }}
          >
            <SelectTrigger className="w-auto min-w-56">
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
          <Button
            type="button"
            onClick={onAdd}
            onPointerEnter={onAddIntent}
            onPointerDown={onAddIntent}
            onFocus={onAddIntent}
          >
            <AddIcon />
            {addLabel}
          </Button>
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
            <SheetTitle>Sort by</SheetTitle>
            <SheetDescription className="sr-only">
              Choose how the list is ordered.
            </SheetDescription>
          </SheetHeader>
          <div className="grid gap-2 px-3 pb-2">
            {sortOptions.map((option) => (
              <SortChip
                key={option.value}
                indicatorId={indicatorId}
                selected={sort === option.value}
                onSelect={() => {
                  onSortChange(option.value)
                  setSheetOpen(false)
                }}
              >
                {option.label}
              </SortChip>
            ))}
          </div>
        </SheetContent>
      </Sheet>

      <motion.button
        type="button"
        aria-label={addLabel}
        whileTap={{ scale: 0.94 }}
        transition={tapSpring}
        onClick={onAdd}
        onPointerEnter={onAddIntent}
        onPointerDown={onAddIntent}
        onFocus={onAddIntent}
        className="bg-primary text-primary-foreground fixed right-4 z-40 flex h-14 items-center gap-2 rounded-full px-4 font-sans text-sm font-semibold shadow-lg md:hidden"
        style={{ bottom: "var(--mobile-tab-bar-clearance, 0px)" }}
      >
        <AddIcon className="size-5" />
        {addLabel}
      </motion.button>
    </MotionConfig>
  )
}
