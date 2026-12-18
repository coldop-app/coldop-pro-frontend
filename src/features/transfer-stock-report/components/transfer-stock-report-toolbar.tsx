import { useState } from 'react'
import type { Table } from '@tanstack/react-table'
import {
  AlertCircleIcon,
  EyeIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  Loader2Icon,
  RefreshCwIcon,
  SearchIcon,
} from 'lucide-react'
import { DatePickerInput } from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseDateKey, toDateKey } from '@/features/finances/shared/date-keys'
import { ViewFiltersSheet } from '@/features/transfer-stock-report/components/view-filters'
import type { TransferStockReportFilters } from '@/features/transfer-stock-report/types'
import type { TransferStockReportRow } from '@/features/transfer-stock-report/utils/report-helpers'
import { cn } from '@/lib/utils'

type TransferStockReportToolbarProps = {
  filters: TransferStockReportFilters
  onApply: (next: TransferStockReportFilters) => void
  onReset: () => void
  onRefresh: () => void
  controlTable: Table<TransferStockReportRow> | null
  isLoading?: boolean
  isRefreshing?: boolean
  isExportingPdf?: boolean
  isExportingExcel?: boolean
  onExportPdf?: () => void
  onExportExcel?: () => void
  onPreview?: () => void
  exportDisabled?: boolean
  className?: string
}

function normalizeKey(value: string | undefined): string {
  return value ?? ''
}

export function TransferStockReportToolbar({
  filters,
  onApply,
  onReset,
  onRefresh,
  controlTable,
  isLoading = false,
  isRefreshing = false,
  isExportingPdf = false,
  isExportingExcel = false,
  onExportPdf,
  onExportExcel,
  onPreview,
  exportDisabled = false,
  className,
}: TransferStockReportToolbarProps) {
  const [draftFrom, setDraftFrom] = useState<Date | undefined>(() =>
    parseDateKey(filters.fromDate),
  )
  const [draftTo, setDraftTo] = useState<Date | undefined>(() =>
    parseDateKey(filters.toDate),
  )
  const [draftSearch, setDraftSearch] = useState(filters.q ?? '')
  const [syncedFilters, setSyncedFilters] = useState(filters)

  // Re-seed the drafts whenever the applied filters change from outside (e.g. Reset).
  if (syncedFilters !== filters) {
    setSyncedFilters(filters)
    setDraftFrom(parseDateKey(filters.fromDate))
    setDraftTo(parseDateKey(filters.toDate))
    setDraftSearch(filters.q ?? '')
  }

  const draftFromKey = draftFrom ? toDateKey(draftFrom) : undefined
  const draftToKey = draftTo ? toDateKey(draftTo) : undefined
  const draftSearchValue = draftSearch.trim()

  const hasDateRangeError =
    draftFromKey != null && draftToKey != null && draftFromKey > draftToKey

  const isStale =
    normalizeKey(draftFromKey) !== normalizeKey(filters.fromDate) ||
    normalizeKey(draftToKey) !== normalizeKey(filters.toDate) ||
    draftSearchValue !== normalizeKey(filters.q)

  const canApply = isStale && !hasDateRangeError

  function handleApply() {
    if (!canApply) return
    onApply({
      fromDate: draftFromKey,
      toDate: draftToKey,
      q: draftSearchValue || undefined,
    })
  }

  function handleReset() {
    setDraftFrom(undefined)
    setDraftTo(undefined)
    setDraftSearch('')
    onReset()
  }

  return (
    <div className={cn('w-full min-w-0 space-y-3', className)}>
      <div
        className={cn(
          'flex w-full min-w-0 flex-col gap-3 sm:gap-4',
          'lg:flex-row lg:flex-nowrap lg:items-end lg:gap-3',
        )}
      >
        <div className="flex min-w-0 shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3 lg:gap-3">
          <DatePickerInput
            id="transfer-stock-report-from"
            label="From"
            value={draftFrom}
            onChange={setDraftFrom}
            aria-invalid={hasDateRangeError}
            className="min-w-0 sm:w-[180px]"
          />
          <DatePickerInput
            id="transfer-stock-report-to"
            label="To"
            value={draftTo}
            onChange={setDraftTo}
            aria-invalid={hasDateRangeError}
            className="min-w-0 sm:w-[180px]"
          />

          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <Button
              type="button"
              className="min-w-0"
              disabled={!canApply}
              onClick={handleApply}
            >
              Apply
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-w-0"
              onClick={handleReset}
            >
              Reset
            </Button>
          </div>
        </div>

        <div className="relative min-w-0 lg:min-w-44 lg:flex-1">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            type="search"
            placeholder="Search transfer stock report..."
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleApply()
            }}
            disabled={isLoading}
            className="w-full pl-9"
            aria-label="Search transfer stock report"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {controlTable ? <ViewFiltersSheet table={controlTable} /> : null}

          <Button
            type="button"
            variant="outline"
            className="min-w-0 gap-1.5 lg:flex-none"
            aria-label="Export transfer stock report to PDF"
            disabled={exportDisabled || isExportingPdf}
            onClick={onExportPdf}
          >
            {isExportingPdf ? (
              <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden />
            ) : (
              <FileTextIcon className="size-4 shrink-0" aria-hidden />
            )}
            <span className="truncate">PDF</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            className="min-w-0 gap-1.5 lg:flex-none"
            aria-label="Preview transfer stock report"
            onClick={onPreview}
            disabled={exportDisabled}
          >
            <EyeIcon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">Preview</span>
          </Button>

          <Button
            type="button"
            className="min-w-0 gap-1.5 lg:flex-none"
            aria-label="Export transfer stock report to Excel"
            onClick={onExportExcel}
            disabled={exportDisabled || isExportingExcel}
          >
            {isExportingExcel ? (
              <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden />
            ) : (
              <FileSpreadsheetIcon className="size-4 shrink-0" aria-hidden />
            )}
            <span className="truncate">
              {isExportingExcel ? 'Exporting…' : 'Excel'}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0"
            aria-label="Refresh transfer stock report"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            <RefreshCwIcon
              className={cn('size-4', isRefreshing && 'animate-spin')}
              aria-hidden
            />
          </Button>
        </div>
      </div>

      {hasDateRangeError ? (
        <p
          role="alert"
          className="text-destructive flex items-center gap-1.5 text-sm"
        >
          <AlertCircleIcon className="size-4 shrink-0" aria-hidden />
          From date must be on or before To date.
        </p>
      ) : isStale ? (
        <p
          role="status"
          aria-live="polite"
          className="text-muted-foreground flex items-center gap-1.5 text-sm"
        >
          <AlertCircleIcon className="size-4 shrink-0" aria-hidden />
          Filters changed — press Apply to update the report.
        </p>
      ) : null}
    </div>
  )
}
