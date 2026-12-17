import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

type ListPaginationFooterProps = {
  rangeStart: number
  rangeEnd: number
  totalItems: number
  itemLabel: string
  currentPage: number
  totalPages: number
  pageSize: number
  pageSizeOptions: readonly number[]
  onPageSizeChange: (pageSize: number) => void
  onPreviousPage: () => void
  onNextPage: () => void
  isPreviousDisabled: boolean
  isNextDisabled: boolean
}

export function ListPaginationFooter({
  rangeStart,
  rangeEnd,
  totalItems,
  itemLabel,
  currentPage,
  totalPages,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  onPreviousPage,
  onNextPage,
  isPreviousDisabled,
  isNextDisabled,
}: ListPaginationFooterProps) {
  return (
    <div className="border-border flex flex-col gap-3 border-t px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground text-sm">
        Showing{' '}
        <span className="text-foreground font-medium tabular-nums">
          {rangeStart}–{rangeEnd}
        </span>{' '}
        of <span className="text-foreground font-medium tabular-nums">{totalItems}</span>{' '}
        {itemLabel}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-sm">Rows</span>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              if (value) onPageSizeChange(Number(value))
            }}
            items={pageSizeOptions.map((size) => ({
              label: `${size}`,
              value: `${size}`,
            }))}
          >
            <SelectTrigger size="sm" className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent side="top">
              <SelectGroup>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={`${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm font-medium tabular-nums">
          Page {currentPage} of {totalPages}
        </p>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onPreviousPage}
            disabled={isPreviousDisabled}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onNextPage}
            disabled={isNextDisabled}
            aria-label="Next page"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
