import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ListPaginationFooter } from '@/features/finances/components/list-pagination-footer'
import {
  getCellClassName,
  getHeadClassName,
  STICKY_TABLE_SCROLL_CLASS,
  TABLE_GRID_CLASS,
  type TableColumnMeta,
} from '@/features/finances/components/table-styles'
import { VoucherRowActions } from '@/features/finances/components/voucher-tab/voucher-row-actions'
import { PAGE_SIZE_OPTIONS, usePagination } from '@/features/finances/hooks/use-pagination'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { Voucher } from '@/features/finances/types'
import { useStickyTableScroll } from '@/lib/table/use-sticky-table-scroll'
import { cn } from '@/lib/utils'

type SortKey = 'date' | 'amount' | 'voucherNo'
type SortDir = 'asc' | 'desc'

type DataTableProps = {
  data: Voucher[]
  /** Changes when search or filters change so pagination returns to page 1. */
  resetKey: string
  onEdit: (voucher: Voucher) => void
  onCancel: (voucher: Voucher) => void
}

const META = {
  voucherNo: { mono: true, compact: true } satisfies TableColumnMeta,
  date: { compact: true } satisfies TableColumnMeta,
  party: { wrap: true } satisfies TableColumnMeta,
  amount: { align: 'right', numeric: true } satisfies TableColumnMeta,
  narration: { wrap: true } satisfies TableColumnMeta,
  actions: { compact: true } satisfies TableColumnMeta,
}

function SortButton({
  column,
  label,
  sortKey,
  sortDir,
  onToggle,
}: {
  column: SortKey
  label: string
  sortKey: SortKey
  sortDir: SortDir
  onToggle: (key: SortKey) => void
}) {
  const active = sortKey === column
  const Icon = !active ? ArrowUpDown : sortDir === 'asc' ? ArrowUp : ArrowDown
  return (
    <button type="button" className="inline-flex items-center gap-1" onClick={() => onToggle(column)}>
      {label}
      <Icon className={cn('size-3.5', active ? 'opacity-100' : 'opacity-40')} />
    </button>
  )
}

export function DataTable({ data, resetKey, onEdit, onCancel }: DataTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => {
      let cmp = 0
      if (sortKey === 'date') {
        cmp =
          a.date.localeCompare(b.date) ||
          a.voucherNo.localeCompare(b.voucherNo, 'en', { numeric: true })
      } else if (sortKey === 'amount') {
        cmp = a.amount - b.amount
      } else {
        cmp = a.voucherNo.localeCompare(b.voucherNo, 'en', { numeric: true })
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, sortDir, sortKey])

  const pagination = usePagination(sorted, `${resetKey}|${sortKey}|${sortDir}`)
  const {
    scrollRef,
    onScroll,
    isHeaderScrolled,
    resetScrollTop,
  } = useStickyTableScroll({ deps: [pagination.pageRows.length] })

  useEffect(() => {
    resetScrollTop()
  }, [pagination.currentPage, resetScrollTop])

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDir(key === 'date' ? 'desc' : 'asc')
  }

  const hasDataRows = pagination.pageRows.length > 0

  return (
    <div className="border-border bg-card min-w-0 overflow-hidden rounded-xl border">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className={STICKY_TABLE_SCROLL_CLASS}
      >
        <Table className={TABLE_GRID_CLASS}>
          <TableHeader
            className={cn(
              'sticky top-0 z-10 [&_tr]:border-0 [&_tr]:hover:bg-transparent',
              isHeaderScrolled && 'shadow-border/80 shadow-[0_1px_0_0]',
            )}
          >
            <TableRow className="border-0">
              <TableHead className={getHeadClassName(META.voucherNo, isHeaderScrolled)}>
                <SortButton
                  column="voucherNo"
                  label="Voucher No."
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </TableHead>
              <TableHead className={getHeadClassName(META.date, isHeaderScrolled)}>
                <SortButton
                  column="date"
                  label="Date"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </TableHead>
              <TableHead className={getHeadClassName(META.party, isHeaderScrolled)}>
                Debit
              </TableHead>
              <TableHead className={getHeadClassName(META.party, isHeaderScrolled)}>
                Credit
              </TableHead>
              <TableHead className={getHeadClassName(META.amount, isHeaderScrolled)}>
                <SortButton
                  column="amount"
                  label="Amount"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </TableHead>
              <TableHead className={getHeadClassName(META.narration, isHeaderScrolled)}>
                Narration
              </TableHead>
              <TableHead className={getHeadClassName(META.actions, isHeaderScrolled)}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:last-child]:border-0">
            {hasDataRows ? (
              pagination.pageRows.map((voucher) => (
                <TableRow
                  key={voucher.id}
                  className="even:bg-muted/20 hover:bg-muted/40 border-0"
                >
                  <TableCell className={getCellClassName(META.voucherNo)}>
                    {voucher.voucherNo}
                  </TableCell>
                  <TableCell
                    className={cn(getCellClassName(META.date), 'font-semibold')}
                  >
                    {formatDateKey(voucher.date)}
                  </TableCell>
                  <TableCell className={getCellClassName(META.party)}>
                    {voucher.debit}
                  </TableCell>
                  <TableCell className={getCellClassName(META.party)}>
                    {voucher.credit}
                  </TableCell>
                  <TableCell
                    className={cn(getCellClassName(META.amount), 'font-semibold')}
                  >
                    {formatInr(voucher.amount)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      getCellClassName(META.narration),
                      'text-muted-foreground',
                    )}
                  >
                    {voucher.narration}
                  </TableCell>
                  <TableCell className={getCellClassName(META.actions)}>
                    <VoucherRowActions
                      voucher={voucher}
                      size="icon"
                      onEdit={onEdit}
                      onCancel={onCancel}
                    />
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow className="border-0">
                <TableCell
                  colSpan={7}
                  className="text-muted-foreground h-32 text-center text-sm"
                >
                  No vouchers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {hasDataRows ? (
        <ListPaginationFooter
          rangeStart={pagination.rangeStart}
          rangeEnd={pagination.rangeEnd}
          totalItems={sorted.length}
          itemLabel="vouchers"
          currentPage={pagination.currentPage}
          totalPages={pagination.pageCount}
          pageSize={pagination.pageSize}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          onPageSizeChange={pagination.setPageSize}
          onPreviousPage={pagination.previousPage}
          onNextPage={pagination.nextPage}
          isPreviousDisabled={pagination.isPreviousDisabled}
          isNextDisabled={pagination.isNextDisabled}
        />
      ) : null}
    </div>
  )
}
