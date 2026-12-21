import { useEffect, useMemo, useState } from 'react'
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
import { LedgerStatementLink } from '@/features/finances/components/ledger-statement-link'
import { LedgerBalance, LedgerKindBadge } from '@/features/finances/components/ledger-tab/ledger-badges'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import { ListPaginationFooter } from '@/features/finances/components/list-pagination-footer'
import {
  getCellClassName,
  getHeadClassName,
  STICKY_TABLE_SCROLL_CLASS,
  TABLE_GRID_CLASS,
  type TableColumnMeta,
} from '@/features/finances/components/table-styles'
import { PAGE_SIZE_OPTIONS, usePagination } from '@/features/finances/hooks/use-pagination'
import { canDeleteLedger, canEditLedger } from '@/features/finances/mappers/map-ledger'
import type { FinancesPeriod } from '@/features/finances/search'
import { formatBalance } from '@/features/finances/shared/format-currency'
import type { Ledger } from '@/features/finances/types'
import { useStickyTableScroll } from '@/lib/table/use-sticky-table-scroll'
import { cn } from '@/lib/utils'

type DataTableProps = {
  data: Ledger[]
  resetKey: string
  period: FinancesPeriod
  onEdit: (ledger: Ledger) => void
  onDelete: (ledger: Ledger) => void
}

const META = {
  name: { wrap: true } satisfies TableColumnMeta,
  type: { compact: true } satisfies TableColumnMeta,
  subType: { wrap: true } satisfies TableColumnMeta,
  category: { compact: true } satisfies TableColumnMeta,
  opening: { align: 'right', numeric: true } satisfies TableColumnMeta,
  balance: { align: 'right', numeric: true } satisfies TableColumnMeta,
  kind: { compact: true } satisfies TableColumnMeta,
  actions: { compact: true } satisfies TableColumnMeta,
}

export function DataTable({ data, resetKey, period, onEdit, onDelete }: DataTableProps) {
  const { readOnly } = useFinancesContext()
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, sortDir])

  const pagination = usePagination(sorted, `${resetKey}|${sortDir}`)
  const {
    scrollRef,
    onScroll,
    isHeaderScrolled,
    resetScrollTop,
  } = useStickyTableScroll({ deps: [pagination.pageRows.length] })

  useEffect(() => {
    resetScrollTop()
  }, [pagination.currentPage, resetScrollTop])

  const SortIcon = sortDir === 'asc' ? ArrowUp : ArrowDown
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
              <TableHead className={getHeadClassName(META.name, isHeaderScrolled)}>
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() =>
                    setSortDir((current) => (current === 'asc' ? 'desc' : 'asc'))
                  }
                >
                  Name
                  <SortIcon className="size-3.5" />
                </button>
              </TableHead>
              <TableHead className={getHeadClassName(META.type, isHeaderScrolled)}>
                Type
              </TableHead>
              <TableHead className={getHeadClassName(META.subType, isHeaderScrolled)}>
                Sub-Type
              </TableHead>
              <TableHead className={getHeadClassName(META.category, isHeaderScrolled)}>
                Category
              </TableHead>
              <TableHead className={getHeadClassName(META.opening, isHeaderScrolled)}>
                Opening Balance
              </TableHead>
              <TableHead className={getHeadClassName(META.balance, isHeaderScrolled)}>
                Balance
              </TableHead>
              <TableHead className={getHeadClassName(META.kind, isHeaderScrolled)}>
                Kind
              </TableHead>
              <TableHead className={getHeadClassName(META.actions, isHeaderScrolled)}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:last-child]:border-0">
            {hasDataRows ? (
              pagination.pageRows.map((ledger) => (
                <TableRow
                  key={ledger.id}
                  className="even:bg-muted/20 hover:bg-muted/40 border-0"
                >
                  <TableCell className={getCellClassName(META.name)}>
                    <LedgerStatementLink
                      ledgerId={ledger.id}
                      period={period}
                      className="text-primary font-medium hover:underline"
                    >
                      {ledger.name}
                    </LedgerStatementLink>
                  </TableCell>
                  <TableCell className={getCellClassName(META.type)}>
                    {ledger.type}
                  </TableCell>
                  <TableCell className={getCellClassName(META.subType)}>
                    {ledger.subType}
                  </TableCell>
                  <TableCell
                    className={cn(getCellClassName(META.category), 'max-w-40 truncate')}
                  >
                    {ledger.category}
                  </TableCell>
                  <TableCell
                    className={cn(
                      getCellClassName(META.opening),
                      'text-muted-foreground',
                    )}
                  >
                    {formatBalance(ledger.openingBalance, ledger.openingBalanceSide)}
                  </TableCell>
                  <TableCell className={getCellClassName(META.balance)}>
                    <LedgerBalance ledger={ledger} />
                  </TableCell>
                  <TableCell className={getCellClassName(META.kind)}>
                    <LedgerKindBadge ledger={ledger} />
                  </TableCell>
                  <TableCell className={getCellClassName(META.actions)}>
                    {readOnly ? null : (
                      <div className="flex items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={!canEditLedger(ledger)}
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
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow className="border-0">
                <TableCell
                  colSpan={8}
                  className="text-muted-foreground h-32 text-center text-sm"
                >
                  No ledgers found.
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
