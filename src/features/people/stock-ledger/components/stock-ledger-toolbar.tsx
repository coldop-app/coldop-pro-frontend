import { useState } from 'react'
import type { GroupingState, Table } from '@tanstack/react-table'
import {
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
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { parseDateKey, toDateKey } from '@/features/finances/shared/date-keys'
import { ViewFiltersSheet } from '@/features/people/stock-ledger/components/view-filters'
import type { StockLedgerSearch } from '@/features/people/stock-ledger/search'
import type { StockLedgerTableRow } from '@/features/people/stock-ledger/utils/build-stock-ledger-rows'
import {
  isStockLedgerGrouped,
  STOCK_LEDGER_GROUP_COLUMN_IDS,
  type StockLedgerGroupColumnId,
} from '@/features/people/stock-ledger/utils/stock-ledger-grouping'
import { cn } from '@/lib/utils'

type StockLedgerToolbarProps = {
  search: StockLedgerSearch
  onApply: (patch: StockLedgerSearch) => void
  onReset: () => void
  onRefresh: () => void
  controlTable: Table<StockLedgerTableRow> | null
  grouping: GroupingState
  showStockFilterGrouping: boolean
  onToggleGrouping: (columnId: StockLedgerGroupColumnId) => void
  showLocation: boolean
  onShowLocationChange: (showLocation: boolean) => void
  isLoading?: boolean
  isRefreshing?: boolean
  isExportingPdf?: boolean
  isExportingExcel?: boolean
  onExportPdf?: () => void
  onExportExcel?: () => void
  onPreview?: () => void
  exportDisabled?: boolean
}

export function StockLedgerToolbar({
  search,
  onApply,
  onReset,
  onRefresh,
  controlTable,
  grouping,
  showStockFilterGrouping,
  onToggleGrouping,
  showLocation,
  onShowLocationChange,
  isLoading = false,
  isRefreshing = false,
  isExportingPdf = false,
  isExportingExcel = false,
  onExportPdf,
  onExportExcel,
  onPreview,
  exportDisabled = false,
}: StockLedgerToolbarProps) {
  const [draftFrom, setDraftFrom] = useState<Date | undefined>(
    () => parseDateKey(search.fromDate),
  )
  const [draftTo, setDraftTo] = useState<Date | undefined>(
    () => parseDateKey(search.toDate),
  )
  const [draftSearch, setDraftSearch] = useState(search.q ?? '')
  const [syncedSearch, setSyncedSearch] = useState(search)

  if (
    syncedSearch.fromDate !== search.fromDate ||
    syncedSearch.toDate !== search.toDate ||
    syncedSearch.q !== search.q
  ) {
    setSyncedSearch(search)
    setDraftFrom(parseDateKey(search.fromDate))
    setDraftTo(parseDateKey(search.toDate))
    setDraftSearch(search.q ?? '')
  }

  const isVarietyGrouped = isStockLedgerGrouped(
    grouping,
    STOCK_LEDGER_GROUP_COLUMN_IDS.variety,
  )
  const isStockFilterGrouped = isStockLedgerGrouped(
    grouping,
    STOCK_LEDGER_GROUP_COLUMN_IDS.stockFilter,
  )

  function handleApply() {
    onApply({
      fromDate: draftFrom ? toDateKey(draftFrom) : undefined,
      toDate: draftTo ? toDateKey(draftTo) : undefined,
      q: draftSearch.trim() || undefined,
    })
  }

  function handleReset() {
    setDraftFrom(undefined)
    setDraftTo(undefined)
    setDraftSearch('')
    onReset()
  }

  return (
    <div className="border-border/60 border-t">
      <div className="overflow-x-auto px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
          <div
            className={cn(
              'flex min-w-min flex-col gap-3 sm:gap-4',
              'lg:min-w-0 lg:flex-row lg:flex-nowrap lg:items-end lg:gap-3',
            )}
          >
            <div className="flex min-w-0 shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3">
              <DatePickerInput
                id="stock-ledger-from"
                label="From"
                value={draftFrom}
                onChange={setDraftFrom}
                disabled={isRefreshing}
                className="min-w-0 sm:w-[180px]"
              />
              <DatePickerInput
                id="stock-ledger-to"
                label="To"
                value={draftTo}
                onChange={setDraftTo}
                disabled={isRefreshing}
                className="min-w-0 sm:w-[180px]"
              />
              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                <Button
                  type="button"
                  className="min-w-0"
                  disabled={isRefreshing}
                  onClick={handleApply}
                >
                  Apply
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-w-0"
                  disabled={isRefreshing}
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
                placeholder="Search stock ledger..."
                value={draftSearch}
                onChange={(event) => setDraftSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') handleApply()
                }}
                disabled={isLoading}
                className="w-full pl-9"
                aria-label="Search stock ledger"
              />
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {controlTable ? <ViewFiltersSheet table={controlTable} /> : null}

              <Button
                type="button"
                variant="outline"
                className="min-w-0 gap-1.5"
                disabled={exportDisabled || isExportingPdf}
                onClick={onExportPdf}
              >
                {isExportingPdf ? (
                  <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <FileTextIcon className="size-4 shrink-0" aria-hidden />
                )}
                PDF
              </Button>

              <Button
                type="button"
                variant="outline"
                className="min-w-0 gap-1.5"
                aria-label="Preview stock ledger"
                onClick={onPreview}
                disabled={exportDisabled}
              >
                <EyeIcon className="size-4 shrink-0" aria-hidden />
                Preview
              </Button>

              <Button
                type="button"
                className="min-w-0 gap-1.5"
                aria-label="Export stock ledger to Excel"
                onClick={onExportExcel}
                disabled={exportDisabled || isExportingExcel}
              >
                {isExportingExcel ? (
                  <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <FileSpreadsheetIcon className="size-4 shrink-0" aria-hidden />
                )}
                {isExportingExcel ? 'Exporting…' : 'Excel'}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                aria-label="Refresh stock ledger"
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

          <Separator className="bg-border/60" />

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Switch
                id="stock-ledger-show-location"
                size="sm"
                checked={showLocation}
                onCheckedChange={onShowLocationChange}
                aria-label="Show location"
              />
              <Label
                htmlFor="stock-ledger-show-location"
                className="cursor-pointer text-sm font-medium"
              >
                Show Location
              </Label>
            </div>

            <Button
              type="button"
              size="sm"
              variant={isVarietyGrouped ? 'secondary' : 'outline'}
              className={cn('min-w-0', isVarietyGrouped && 'ring-border ring-1')}
              disabled={isLoading}
              onClick={() =>
                onToggleGrouping(STOCK_LEDGER_GROUP_COLUMN_IDS.variety)
              }
              aria-pressed={isVarietyGrouped}
            >
              {isVarietyGrouped ? 'Ungroup Variety' : 'Group by Variety'}
            </Button>
            {showStockFilterGrouping ? (
              <Button
                type="button"
                size="sm"
                variant={isStockFilterGrouped ? 'secondary' : 'outline'}
                className={cn(
                  'min-w-0',
                  isStockFilterGrouped && 'ring-border ring-1',
                )}
                disabled={isLoading}
                onClick={() =>
                  onToggleGrouping(STOCK_LEDGER_GROUP_COLUMN_IDS.stockFilter)
                }
                aria-pressed={isStockFilterGrouped}
              >
                {isStockFilterGrouped
                  ? 'Ungroup Stock Filter'
                  : 'Group by Stock Filter'}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
