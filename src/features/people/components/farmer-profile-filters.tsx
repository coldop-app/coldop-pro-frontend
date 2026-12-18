import { useEffect, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import { DatePickerInput } from '@/components/date-picker'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type {
  DaybookSearchBy,
  DaybookSort,
  DaybookType,
} from '@/features/daybook/types'
import { parseDateKey, toDateKey } from '@/features/finances/shared/date-keys'
import type { FarmerProfileSearch } from '@/features/people/search'

const SEARCH_DEBOUNCE_MS = 400

const searchByOptions = [
  {
    value: 'gatePassNumber',
    label: 'Gate Pass No',
    placeholder: 'Enter gate pass number',
  },
  {
    value: 'manualParchiNumber',
    label: 'Manual Parchi',
    placeholder: 'Enter manual parchi number',
  },
  {
    value: 'marka',
    label: 'Marka',
    placeholder: 'Search marka, e.g. 42/300',
  },
  {
    value: 'remarks',
    label: 'Remarks',
    placeholder: 'Search in remarks',
  },
] as const

const sortOptions = [
  { value: 'latest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
] as const

const typeOptions = [
  { value: 'all', label: 'All types' },
  { value: 'incoming', label: 'Incoming' },
  { value: 'outgoing', label: 'Outgoing' },
] as const

function isSearchBy(value: string | null): value is DaybookSearchBy {
  return searchByOptions.some((option) => option.value === value)
}

function isSortBy(value: string | null): value is DaybookSort {
  return sortOptions.some((option) => option.value === value)
}

function isGatePassType(value: string | null): value is DaybookType {
  return typeOptions.some((option) => option.value === value)
}

function formatAppliedDateLabel(value?: string): string | null {
  if (!value) return null
  const date = parseDateKey(value)
  if (!date) return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function FarmerGatePassDateFilters({
  from,
  to,
  onApply,
  onReset,
}: {
  from?: string
  to?: string
  onApply: (from?: string, to?: string) => void
  onReset: () => void
}) {
  const [fromDate, setFromDate] = useState<Date | undefined>(() =>
    from ? parseDateKey(from) : undefined,
  )
  const [toDate, setToDate] = useState<Date | undefined>(() =>
    to ? parseDateKey(to) : undefined,
  )

  const hasDraftDates = Boolean(fromDate || toDate)
  const hasAppliedDates = Boolean(from || to)

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:items-center">
        <DatePickerInput
          id="farmer-profile-from-date"
          placeholder="From date"
          value={fromDate}
          onChange={setFromDate}
          className="min-w-0 sm:w-36"
        />
        <DatePickerInput
          id="farmer-profile-to-date"
          placeholder="To date"
          value={toDate}
          onChange={setToDate}
          className="min-w-0 sm:w-36"
        />
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          className="min-h-9 flex-1 sm:flex-none"
          disabled={!hasDraftDates && !hasAppliedDates}
          onClick={() =>
            onApply(
              fromDate ? toDateKey(fromDate) : undefined,
              toDate ? toDateKey(toDate) : undefined,
            )
          }
        >
          Apply dates
        </Button>
        {hasDraftDates || hasAppliedDates ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-9 flex-1 sm:flex-none"
            onClick={() => {
              setFromDate(undefined)
              setToDate(undefined)
              onReset()
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export function FarmerProfileFilters({
  search,
  onSearchChange,
}: {
  search: FarmerProfileSearch
  onSearchChange: (patch: Partial<FarmerProfileSearch>) => void
}) {
  const [draftQ, setDraftQ] = useState(search.q ?? '')

  const [prevSearchQ, setPrevSearchQ] = useState(search.q)
  if (search.q !== prevSearchQ) {
    setPrevSearchQ(search.q)
    setDraftQ(search.q ?? '')
  }

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const next = draftQ.trim()
      const current = search.q ?? ''
      if (next === current) return
      onSearchChange({ q: next || undefined })
    }, SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(handle)
  }, [draftQ, onSearchChange, search.q])

  const searchPlaceholder =
    searchByOptions.find((option) => option.value === search.searchBy)
      ?.placeholder ?? 'Search'

  const fromLabel = formatAppliedDateLabel(search.fromDate)
  const toLabel = formatAppliedDateLabel(search.toDate)
  const hasActiveDates = Boolean(fromLabel || toLabel)

  return (
    <div className="border-border bg-card text-card-foreground overflow-hidden rounded-xl border shadow-sm">
      <div className="p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="min-w-0 sm:w-44 sm:shrink-0">
            <Select
              value={search.searchBy}
              items={[...searchByOptions]}
              onValueChange={(value) => {
                if (!isSearchBy(value)) return
                onSearchChange({ searchBy: value })
              }}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="Search by" />
              </SelectTrigger>
              <SelectContent>
                {searchByOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative min-w-0 flex-1">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              placeholder={searchPlaceholder}
              className="w-full pl-10"
              inputMode="search"
              value={draftQ}
              onChange={(event) => setDraftQ(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                event.preventDefault()
                onSearchChange({ q: draftQ.trim() || undefined })
              }}
              aria-label="Search gate passes"
            />
          </div>
        </div>
      </div>

      <Separator />

      <div className="bg-muted/20 space-y-3 p-3 sm:space-y-4 sm:p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <FarmerGatePassDateFilters
              key={`${search.fromDate ?? ''}-${search.toDate ?? ''}`}
              from={search.fromDate}
              to={search.toDate}
              onApply={(fromDate, toDate) =>
                onSearchChange({ fromDate, toDate })
              }
              onReset={() =>
                onSearchChange({ fromDate: undefined, toDate: undefined })
              }
            />
          </div>

          <div className="grid min-w-0 grid-cols-2 gap-2 sm:w-auto sm:grid-cols-2 lg:shrink-0">
            <Select
              value={search.sort}
              items={[...sortOptions]}
              onValueChange={(value) => {
                if (!isSortBy(value)) return
                onSearchChange({ sort: value })
              }}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={search.type}
              items={[...typeOptions]}
              onValueChange={(value) => {
                if (!isGatePassType(value)) return
                onSearchChange({ type: value })
              }}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                {typeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {hasActiveDates ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-muted-foreground text-xs">Active range:</span>
            {fromLabel ? (
              <Badge variant="outline" className="font-normal tabular-nums">
                From {fromLabel}
              </Badge>
            ) : null}
            {toLabel ? (
              <Badge variant="outline" className="font-normal tabular-nums">
                To {toLabel}
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
