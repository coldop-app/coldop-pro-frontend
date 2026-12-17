import { useMemo, useState } from 'react'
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
  cellClassName,
  headClassName,
  TABLE_GRID_CLASS,
} from '@/features/finances/components/table-styles'
import { VoucherRowActions } from '@/features/finances/components/voucher-tab/voucher-row-actions'
import { PAGE_SIZE_OPTIONS, usePagination } from '@/features/finances/hooks/use-pagination'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { Voucher } from '@/features/finances/types'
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
        cmp = a.date.localeCompare(b.date) || a.voucherNo.localeCompare(b.voucherNo, 'en', { numeric: true })
      } else if (sortKey === 'amount') {
        cmp = a.amount - b.amount
      } else {
        cmp = a.voucherNo.localeCompare(b.voucherNo, 'en', { numeric: true })
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, sortDir, sortKey])

  const pagination = usePagination(sorted, `${resetKey}|${sortKey}|${sortDir}`)

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortKey(key)
    setSortDir(key === 'date' ? 'desc' : 'asc')
  }

  return (
    <div className="border-border bg-card min-w-0 overflow-hidden rounded-xl border">
      <div className="max-h-[min(70vh,42rem)] overflow-auto">
        <Table className={TABLE_GRID_CLASS}>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead className={headClassName}>
                <SortButton
                  column="voucherNo"
                  label="Voucher No."
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </TableHead>
              <TableHead className={headClassName}>
                <SortButton
                  column="date"
                  label="Date"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </TableHead>
              <TableHead className={headClassName}>Debit</TableHead>
              <TableHead className={headClassName}>Credit</TableHead>
              <TableHead className={cn(headClassName, 'text-right')}>
                <SortButton
                  column="amount"
                  label="Amount"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onToggle={toggleSort}
                />
              </TableHead>
              <TableHead className={headClassName}>Narration</TableHead>
              <TableHead className={headClassName}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageRows.length > 0 ? (
              pagination.pageRows.map((voucher) => (
                <TableRow key={voucher.id} className="hover:bg-muted/30 bg-background border-0">
                  <TableCell className={cn(cellClassName, 'font-mono')}>{voucher.voucherNo}</TableCell>
                  <TableCell className={cn(cellClassName, 'font-semibold tabular-nums')}>
                    {formatDateKey(voucher.date)}
                  </TableCell>
                  <TableCell className={cn(cellClassName, 'max-w-48 whitespace-normal')}>
                    {voucher.debit}
                  </TableCell>
                  <TableCell className={cn(cellClassName, 'max-w-48 whitespace-normal')}>
                    {voucher.credit}
                  </TableCell>
                  <TableCell className={cn(cellClassName, 'text-right font-semibold tabular-nums')}>
                    {formatInr(voucher.amount)}
                  </TableCell>
                  <TableCell
                    className={cn(cellClassName, 'text-muted-foreground max-w-64 whitespace-normal')}
                  >
                    {voucher.narration}
                  </TableCell>
                  <TableCell className={cellClassName}>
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
                <TableCell colSpan={7} className="text-muted-foreground h-32 text-center text-sm">
                  No vouchers found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {pagination.pageRows.length > 0 ? (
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
