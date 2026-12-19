import { Button } from '@/components/ui/button'
import {
  FieldDescription,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ShedDispatchStockSummary } from '@/features/shed/utils/build-shed-dispatch-stock-summary'
import { ApiError } from '@/lib/api/client'

const bagFormatter = new Intl.NumberFormat('en-IN')

type ShedDispatchStockSummaryProps = {
  dispatchKind: 'farmer' | 'owner'
  farmerSelected: boolean
  summary: ShedDispatchStockSummary | null
  isLoading: boolean
  error: unknown
  onRetry: () => void
}

function formatBags(value: number): string {
  return value > 0 ? bagFormatter.format(value) : '—'
}

export function ShedDispatchStockSummary({
  dispatchKind,
  farmerSelected,
  summary,
  isLoading,
  error,
  onRetry,
}: ShedDispatchStockSummaryProps) {
  const waitingForFarmer = dispatchKind === 'farmer' && !farmerSelected
  const title =
    dispatchKind === 'owner' ? 'Owned shed stock' : 'Farmer shed stock'
  const description =
    dispatchKind === 'owner'
      ? 'Remaining owned bags on the shed, by variety and size.'
      : 'Remaining bags on the shed for this farmer, by variety and size.'

  return (
    <FieldSet>
      <FieldLegend className="font-heading text-base font-semibold">{title}</FieldLegend>
      <FieldDescription>{description}</FieldDescription>

      {waitingForFarmer ? (
        <p className="text-muted-foreground mt-4 text-sm">
          Select a farmer to see remaining shed stock.
        </p>
      ) : isLoading ? (
        <div className="mt-4 space-y-2" aria-busy="true" aria-label="Loading shed stock">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-3/4" />
        </div>
      ) : error ? (
        <div className="mt-4 flex flex-col items-start gap-2">
          <p role="alert" className="text-destructive text-sm">
            {error instanceof ApiError && error.message
              ? error.message
              : 'Could not load shed stock.'}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : !summary || summary.rows.length === 0 ? (
        <p className="text-muted-foreground mt-4 text-sm">
          No remaining shed stock for this selection.
        </p>
      ) : (
        <div className="border-border mt-4 overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-9 px-2.5 text-xs sm:text-sm">Variety</TableHead>
                {summary.sizes.map((size) => (
                  <TableHead
                    key={size.id}
                    className="h-9 px-2.5 text-right text-xs sm:text-sm"
                  >
                    {size.label}
                  </TableHead>
                ))}
                <TableHead className="h-9 px-2.5 text-right text-xs sm:text-sm">
                  Total
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.rows.map((row) => (
                <TableRow key={row.varietyId} className="hover:bg-transparent">
                  <TableCell className="px-2.5 py-2 text-sm font-medium">
                    {row.varietyLabel}
                  </TableCell>
                  {summary.sizes.map((size) => (
                    <TableCell
                      key={size.id}
                      className="px-2.5 py-2 text-right text-sm tabular-nums"
                    >
                      {formatBags(row.quantitiesBySizeId[size.id] ?? 0)}
                    </TableCell>
                  ))}
                  <TableCell className="px-2.5 py-2 text-right text-sm font-medium tabular-nums">
                    {formatBags(row.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="hover:bg-transparent">
                <TableCell className="px-2.5 py-2 text-sm">Total</TableCell>
                {summary.sizes.map((size) => (
                  <TableCell
                    key={size.id}
                    className="px-2.5 py-2 text-right text-sm tabular-nums"
                  >
                    {formatBags(summary.totalsBySizeId[size.id] ?? 0)}
                  </TableCell>
                ))}
                <TableCell className="px-2.5 py-2 text-right text-sm tabular-nums">
                  {formatBags(summary.grandTotal)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </FieldSet>
  )
}
