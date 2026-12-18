import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { StockMetric } from '@/features/people/types'
import { cn } from '@/lib/utils'
import {
  getCellClassName,
  getFooterClassName,
  getHeadClassName,
  stockSummaryAccentBgClass,
  stockSummaryAccentHoverClass,
  stockSummaryAccentTextClass,
  TABLE_GRID_CLASS,
} from '@/features/people/components/farmer-stock-summary-table-styles'

const bagCountFormatter = new Intl.NumberFormat('en-IN')

export type StockSummaryPivotRow = {
  varietyKey: string
  varietyLabel: string
  quantitiesBySizeId: Map<string, number>
  total: number
}

export type StockSummarySizeColumn = {
  id: string
  label: string
}

export type StockSummarySelectedCell = {
  varietyId: string | null
  varietyLabel: string
  commoditySizeId: string
  sizeLabel: string
  total: number
}

type FarmerStockSummaryTableProps = {
  rows: StockSummaryPivotRow[]
  sizes: StockSummarySizeColumn[]
  footerBySize: Map<string, number>
  grandTotal: number
  metric: StockMetric
  onCellSelect: (cell: StockSummarySelectedCell) => void
}

export function FarmerStockSummaryTable({
  rows,
  sizes,
  footerBySize,
  grandTotal,
  metric,
  onCellSelect,
}: FarmerStockSummaryTableProps) {
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  const accentTextClass = stockSummaryAccentTextClass(metric)
  const accentBgClass = stockSummaryAccentBgClass(metric)
  const accentHoverClass = stockSummaryAccentHoverClass(metric)

  const handleTableScroll = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    setIsHeaderScrolled(el.scrollTop > 0)
  }, [])

  useEffect(() => {
    handleTableScroll()
  }, [handleTableScroll, rows.length])

  const handleCellClick = (cell: StockSummarySelectedCell) => {
    if (cell.total <= 0) return
    onCellSelect(cell)
  }

  if (rows.length === 0) {
    return (
      <div className="border-border text-muted-foreground flex min-h-32 items-center justify-center rounded-lg border px-4 text-sm">
        No stock found for this filter.
      </div>
    )
  }

  return (
    <div className="border-border min-w-0 overflow-hidden rounded-lg border">
      <div
        ref={scrollContainerRef}
        onScroll={handleTableScroll}
        className="max-h-[min(70vh,42rem)] overflow-auto **:data-[slot=table-container]:overflow-visible"
      >
        <Table className={TABLE_GRID_CLASS}>
          <TableHeader
            className={cn(
              'sticky top-0 z-10 [&_tr]:border-0 [&_tr]:hover:bg-transparent',
              isHeaderScrolled && 'shadow-border/80 shadow-[0_1px_0_0]',
            )}
          >
            <TableRow className="border-0">
              <TableHead
                className={getHeadClassName({ sticky: true }, isHeaderScrolled)}
              >
                Varieties
              </TableHead>

              {sizes.map((size) => (
                <TableHead
                  key={size.id}
                  className={getHeadClassName(
                    { numeric: true, align: 'right' },
                    isHeaderScrolled,
                  )}
                >
                  {size.label}
                </TableHead>
              ))}

              <TableHead
                className={getHeadClassName(
                  { numeric: true, align: 'right' },
                  isHeaderScrolled,
                )}
              >
                Total
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="[&_tr:last-child]:border-0">
            {rows.map((row) => (
              <TableRow
                key={row.varietyKey}
                className="even:bg-muted/20 hover:bg-muted/40 border-0"
              >
                <TableCell
                  className={getCellClassName({ sticky: true })}
                  title={row.varietyLabel}
                >
                  <span className="block max-w-40 truncate font-medium sm:max-w-none">
                    {row.varietyLabel}
                  </span>
                </TableCell>

                {sizes.map((size) => {
                  const value = row.quantitiesBySizeId.get(size.id) ?? 0
                  const isClickable = value > 0

                  return (
                    <TableCell
                      key={`${row.varietyKey}-${size.id}`}
                      className={cn(
                        getCellClassName({
                          numeric: true,
                          align: 'right',
                        }),
                        value === 0 && 'text-muted-foreground font-normal',
                        isClickable &&
                          cn(
                            'focus-visible:ring-ring/30 cursor-pointer transition-colors focus-visible:ring-2 focus-visible:outline-none',
                            accentHoverClass,
                          ),
                      )}
                      tabIndex={isClickable ? 0 : undefined}
                      role={isClickable ? 'button' : undefined}
                      aria-label={
                        isClickable
                          ? `View breakdown for ${row.varietyLabel}, ${size.label}, ${bagCountFormatter.format(value)} bags`
                          : undefined
                      }
                      onClick={
                        isClickable
                          ? () =>
                              handleCellClick({
                                varietyId:
                                  row.varietyKey === 'null'
                                    ? null
                                    : row.varietyKey,
                                varietyLabel: row.varietyLabel,
                                commoditySizeId: size.id,
                                sizeLabel: size.label,
                                total: value,
                              })
                          : undefined
                      }
                      onKeyDown={
                        isClickable
                          ? (event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault()
                                handleCellClick({
                                  varietyId:
                                    row.varietyKey === 'null'
                                      ? null
                                      : row.varietyKey,
                                  varietyLabel: row.varietyLabel,
                                  commoditySizeId: size.id,
                                  sizeLabel: size.label,
                                  total: value,
                                })
                              }
                            }
                          : undefined
                      }
                    >
                      {bagCountFormatter.format(value)}
                    </TableCell>
                  )
                })}

                <TableCell
                  className={cn(
                    getCellClassName({
                      numeric: true,
                      align: 'right',
                    }),
                    accentTextClass,
                  )}
                >
                  {bagCountFormatter.format(row.total)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>

          <TableFooter className="bg-muted/30 [&_tr]:border-0">
            <TableRow className="border-0 hover:bg-transparent">
              <TableCell className={getFooterClassName({ sticky: true })}>
                Bag Total
              </TableCell>

              {sizes.map((size) => (
                <TableCell
                  key={`footer-${size.id}`}
                  className={getFooterClassName({
                    numeric: true,
                    align: 'right',
                  })}
                >
                  {bagCountFormatter.format(footerBySize.get(size.id) ?? 0)}
                </TableCell>
              ))}

              <TableCell
                className={cn(
                  getFooterClassName({ numeric: true, align: 'right' }),
                  accentBgClass,
                  accentTextClass,
                )}
              >
                {bagCountFormatter.format(grandTotal)}
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </div>
  )
}
