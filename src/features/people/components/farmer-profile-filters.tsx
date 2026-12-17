import { useEffect, useState } from 'react'
import { SearchIcon, XIcon } from 'lucide-react'
import { DatePickerInput } from '@/components/date-picker'
import { Button } from '@/components/ui/button'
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

export function FarmerProfileFilters({
  search,
  onSearchChange,
}: {
  search: FarmerProfileSearch
  onSearchChange: (patch: Partial<FarmerProfileSearch>) => void
}) {
  const [draftQ, setDraftQ] = useState(search.q ?? '')
  const [draftFrom, setDraftFrom] = useState<Date | undefined>(() =>
    search.fromDate ? parseDateKey(search.fromDate) : undefined,
  )
  const [draftTo, setDraftTo] = useState<Date | undefined>(() =>
    search.toDate ? parseDateKey(search.toDate) : undefined,
  )

  const [prevSearchQ, setPrevSearchQ] = useState(search.q)
  if (search.q !== prevSearchQ) {
    setPrevSearchQ(search.q)
    setDraftQ(search.q ?? '')
  }

  const searchDatesKey = `${search.fromDate ?? ''}|${search.toDate ?? ''}`
  const [prevSearchDatesKey, setPrevSearchDatesKey] = useState(searchDatesKey)
  if (searchDatesKey !== prevSearchDatesKey) {
    setPrevSearchDatesKey(searchDatesKey)
    setDraftFrom(search.fromDate ? parseDateKey(search.fromDate) : undefined)
    setDraftTo(search.toDate ? parseDateKey(search.toDate) : undefined)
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

  const hasDraftDates = Boolean(draftFrom || draftTo)
  const hasAppliedDates = Boolean(search.fromDate || search.toDate)

  function applyDates() {
    onSearchChange({
      fromDate: draftFrom ? toDateKey(draftFrom) : undefined,
      toDate: draftTo ? toDateKey(draftTo) : undefined,
    })
  }

  function clearDates() {
    setDraftFrom(undefined)
    setDraftTo(undefined)
    onSearchChange({ fromDate: undefined, toDate: undefined })
  }

  return (
    <section className="bg-card ring-foreground/5 flex flex-col gap-3 rounded-xl p-3 shadow-sm ring-1 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          value={search.searchBy}
          items={[...searchByOptions]}
          onValueChange={(value) => {
            if (!isSearchBy(value)) return
            onSearchChange({ searchBy: value })
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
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

        <InputGroup className="flex-1">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={draftQ}
            placeholder={searchPlaceholder}
            onChange={(event) => setDraftQ(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              event.preventDefault()
              onSearchChange({ q: draftQ.trim() || undefined })
            }}
            aria-label="Search gate passes"
          />
          {draftQ ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label="Clear search"
                onClick={() => {
                  setDraftQ('')
                  onSearchChange({ q: undefined })
                }}
              >
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>

      <div className="bg-muted/20 flex flex-col gap-2 rounded-lg p-2 sm:flex-row sm:flex-wrap sm:items-end">
        <DatePickerInput
          id="farmer-profile-from-date"
          label="From date"
          placeholder="From date"
          value={draftFrom}
          onChange={setDraftFrom}
          className="sm:w-44"
        />
        <DatePickerInput
          id="farmer-profile-to-date"
          label="To date"
          placeholder="To date"
          value={draftTo}
          onChange={setDraftTo}
          className="sm:w-44"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            className="h-9"
            disabled={!hasDraftDates && !hasAppliedDates}
            onClick={applyDates}
          >
            Apply dates
          </Button>
          {hasDraftDates || hasAppliedDates ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9"
              onClick={clearDates}
            >
              Clear dates
            </Button>
          ) : null}
        </div>

        <div className="ml-auto flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Select
            value={search.sort}
            items={[...sortOptions]}
            onValueChange={(value) => {
              if (!isSortBy(value)) return
              onSearchChange({ sort: value })
            }}
          >
            <SelectTrigger className="w-full min-w-0 sm:w-40">
              <SelectValue placeholder="Sort by" />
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
            <SelectTrigger className="w-full min-w-0 sm:w-36">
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
    </section>
  )
}
