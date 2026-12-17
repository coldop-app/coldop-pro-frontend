import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { LedgerBalance, LedgerKindBadge } from '@/features/finances/components/ledger-tab/ledger-badges'
import { ListPaginationFooter } from '@/features/finances/components/list-pagination-footer'
import {
  cellClassName,
  headClassName,
  TABLE_GRID_CLASS,
} from '@/features/finances/components/table-styles'
import { PAGE_SIZE_OPTIONS, usePagination } from '@/features/finances/hooks/use-pagination'
import { canDeleteLedger } from '@/features/finances/mappers/map-ledger'
import type { FinancesPeriod } from '@/features/finances/search'
import { formatBalance } from '@/features/finances/shared/format-currency'
import type { Ledger } from '@/features/finances/types'
import { cn } from '@/lib/utils'

type DataTableProps = {
  data: Ledger[]
  resetKey: string
  period: FinancesPeriod
  onEdit: (ledger: Ledger) => void
  onDelete: (ledger: Ledger) => void
}

export function DataTable({ data, resetKey, period, onEdit, onDelete }: DataTableProps) {
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, sortDir])

  const pagination = usePagination(sorted, `${resetKey}|${sortDir}`)
  const SortIcon = sortDir === 'asc' ? ArrowUp : ArrowDown

  return (
    <div className="border-border bg-card min-w-0 overflow-hidden rounded-xl border">
      <div className="max-h-[min(70vh,42rem)] overflow-auto">
        <Table className={TABLE_GRID_CLASS}>
          <TableHeader className="sticky top-0 z-10">
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead className={headClassName}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))}
                >
                  Name
                  <SortIcon className="size-3.5" />
                </button>
              </TableHead>
              <TableHead className={headClassName}>Type</TableHead>
              <TableHead className={headClassName}>Sub-Type</TableHead>
              <TableHead className={headClassName}>Category</TableHead>
              <TableHead className={cn(headClassName, 'text-right')}>Opening Balance</TableHead>
              <TableHead className={cn(headClassName, 'text-right')}>Balance</TableHead>
              <TableHead className={headClassName}>Kind</TableHead>
              <TableHead className={headClassName}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageRows.length > 0 ? (
              pagination.pageRows.map((ledger) => (
                <TableRow key={ledger.id} className="hover:bg-muted/30 bg-background border-0">
                  <TableCell className={cn(cellClassName, 'whitespace-normal')}>
                    <Link
                      to="/finances/ledgers/$id"
                      params={{ id: ledger.id }}
                      search={{ period }}
                      className="text-primary font-medium hover:underline"
                    >
                      {ledger.name}
                    </Link>
                  </TableCell>
                  <TableCell className={cellClassName}>{ledger.type}</TableCell>
                  <TableCell className={cn(cellClassName, 'whitespace-normal')}>
                    {ledger.subType}
                  </TableCell>
                  <TableCell className={cn(cellClassName, 'max-w-40 truncate')}>
                    {ledger.category}
                  </TableCell>
                  <TableCell className={cn(cellClassName, 'text-muted-foreground text-right tabular-nums')}>
                    {formatBalance(ledger.openingBalance, ledger.openingBalanceSide)}
                  </TableCell>
                  <TableCell className={cn(cellClassName, 'text-right')}>
                    <LedgerBalance ledger={ledger} />
                  </TableCell>
                  <TableCell className={cellClassName}>
                    <LedgerKindBadge ledger={ledger} />
                  </TableCell>
                  <TableCell className={cellClassName}>
                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ledger ${ledger.name}`}
                        onClick={() => onEdit(ledger)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        disabled={!canDeleteLedger(ledger)}
                        aria-label={`Delete ledger ${ledger.name}`}
                        onClick={() => onDelete(ledger)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow className="border-0">
                <TableCell colSpan={8} className="text-muted-foreground h-32 text-center text-sm">
                  No ledgers found.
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
          itemLabel="ledgers"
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
