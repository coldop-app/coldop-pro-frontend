import { Input } from '@/components/ui/input'
import type { ShedDispatchAllocationProposal } from '@/features/shed/types'
import { numericInputProps, parseOptionalNumber } from '@/lib/form-utils'

function formatQuantity(value: number): string {
  return value.toLocaleString('en-IN')
}

function sourceTypeLabel(type: ShedDispatchAllocationProposal['sourceType']): string {
  return type === 'storage_to_shed' ? 'STS' : 'DES'
}

export type ShedDispatchShortfall = {
  varietyId: string
  commoditySizeId: string
  requested: number
  allocated: number
  shortfall: number
}

type DispatchSourceLotsStepProps = {
  allocations: ShedDispatchAllocationProposal[]
  shortfalls: ShedDispatchShortfall[]
  onChangeQuantity: (index: number, quantity: number | undefined) => void
  isLoading?: boolean
  disabled?: boolean
}

/** Step 2: edit FIFO takes per eligible lot. */
export function DispatchSourceLotsStep({
  allocations,
  shortfalls,
  onChangeQuantity,
  isLoading = false,
  disabled = false,
}: DispatchSourceLotsStepProps) {
  const storeRows = allocations
    .map((row, index) => ({ row, index }))
    .filter((item) => item.row.sourceType === 'storage_to_shed')
  const directRows = allocations
    .map((row, index) => ({ row, index }))
    .filter((item) => item.row.sourceType === 'direct_entry_to_shed')

  const totalTaken = allocations.reduce((sum, row) => sum + row.quantity, 0)

  return (
    <div className="flex flex-col gap-6">
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading eligible lots…</p>
      ) : allocations.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No eligible shed lots match the bag lines. Go back and adjust quantities or variety.
        </p>
      ) : (
        <>
          <p className="text-muted-foreground text-sm">
            Taken{' '}
            <span className="text-foreground font-semibold tabular-nums">
              {formatQuantity(totalTaken)}
            </span>{' '}
            bags across {allocations.length} lots. Adjust takes so totals match your bag lines.
          </p>

          <LotSection
            title="Store to shed"
            rows={storeRows}
            onChangeQuantity={onChangeQuantity}
            disabled={disabled}
          />
          <LotSection
            title="Direct entry"
            rows={directRows}
            onChangeQuantity={onChangeQuantity}
            disabled={disabled}
          />

          {shortfalls.length > 0 ? (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/5 rounded-xl border px-3 py-2 text-sm"
            >
              <p className="text-destructive font-medium">Shortfalls</p>
              <ul className="text-muted-foreground mt-1 list-disc pl-5">
                {shortfalls.map((row) => (
                  <li key={`${row.varietyId}::${row.commoditySizeId}`}>
                    Need {formatQuantity(row.requested)}, allocated{' '}
                    {formatQuantity(row.allocated)} (short{' '}
                    {formatQuantity(row.shortfall)})
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

function LotSection({
  title,
  rows,
  onChangeQuantity,
  disabled,
}: {
  title: string
  rows: Array<{ row: ShedDispatchAllocationProposal; index: number }>
  onChangeQuantity: (index: number, quantity: number | undefined) => void
  disabled: boolean
}) {
  if (rows.length === 0) return null

  const taken = rows.reduce((sum, item) => sum + item.row.quantity, 0)
  const available = rows.reduce((sum, item) => sum + item.row.remainingBefore, 0)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-foreground text-sm font-semibold">{title}</h3>
        <p className="text-muted-foreground text-xs tabular-nums">
          Taken {formatQuantity(taken)} · Available {formatQuantity(available)}
        </p>
      </div>
      <div className="border-border/50 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="border-border/50 bg-muted/50 border-b">
            <tr>
              <th className="text-muted-foreground h-9 px-2 text-left text-xs font-medium">
                Pass
              </th>
              <th className="text-muted-foreground h-9 px-2 text-left text-xs font-medium">
                Variety
              </th>
              <th className="text-muted-foreground h-9 px-2 text-left text-xs font-medium">
                Size
              </th>
              <th className="text-muted-foreground h-9 px-2 text-right text-xs font-medium">
                Available
              </th>
              <th className="text-muted-foreground h-9 px-2 text-right text-xs font-medium">
                Take
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ row, index }) => (
              <tr
                key={`${row.sourceType}:${row.sourceLotId}`}
                className="border-border/40 border-b last:border-0"
              >
                <td className="px-2 py-2 text-xs font-medium tabular-nums">
                  {sourceTypeLabel(row.sourceType)} #{formatQuantity(row.passNumber)}
                  <div className="text-muted-foreground font-normal">{row.entryDate}</div>
                </td>
                <td className="px-2 py-2">{row.varietyLabel}</td>
                <td className="px-2 py-2">{row.sizeLabel}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {formatQuantity(row.remainingBefore)}
                </td>
                <td className="px-2 py-2">
                  <Input
                    {...numericInputProps}
                    inputMode="numeric"
                    className="ml-auto h-8 w-20 text-right tabular-nums"
                    value={row.quantity}
                    disabled={disabled}
                    onChange={(event) =>
                      onChangeQuantity(index, parseOptionalNumber(event.target.value))
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
