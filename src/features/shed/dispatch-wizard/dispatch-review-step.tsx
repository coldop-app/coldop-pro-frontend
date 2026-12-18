import {
  getActiveShedDispatchBagLines,
  sumShedDispatchQuantityIssued,
  type ShedDispatchFormValues,
} from '@/features/shed/schemas/shed-dispatch-form-schema'
import type { ShedDispatchAllocationProposal } from '@/features/shed/types'

type DispatchReviewStepProps = {
  values: ShedDispatchFormValues
  allocations: ShedDispatchAllocationProposal[]
  farmerLabel: string | null
  nextNumber: number | null
}

/** Step 3: confirm and submit. */
export function DispatchReviewStep({
  values,
  allocations,
  farmerLabel,
  nextNumber,
}: DispatchReviewStepProps) {
  const activeLines = getActiveShedDispatchBagLines(values.bagLines)
  const takenAllocations = allocations.filter((row) => row.quantity > 0)

  return (
    <div className="flex flex-col gap-6">
      <div className="border-border/60 grid grid-cols-1 gap-3 rounded-xl border p-4 sm:grid-cols-2">
        <ReviewItem
          label="Dispatch no."
          value={nextNumber != null ? `#${nextNumber.toLocaleString('en-IN')}` : '—'}
        />
        <ReviewItem
          label="Kind"
          value={values.dispatchKind === 'farmer' ? 'Farmer' : 'Owner'}
        />
        {values.dispatchKind === 'farmer' ? (
          <ReviewItem label="Farmer" value={farmerLabel ?? '—'} />
        ) : (
          <ReviewItem label="Stock" value="Owned" />
        )}
        <ReviewItem label="Entry date" value={values.date.slice(0, 10)} />
        <ReviewItem label="From" value={values.from} />
        <ReviewItem label="To" value={values.to} />
        <ReviewItem label="Truck" value={values.truckNumber} />
        <ReviewItem
          label="Total bags"
          value={sumShedDispatchQuantityIssued(values.bagLines).toLocaleString('en-IN')}
        />
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Bag lines</h3>
        <ul className="text-muted-foreground space-y-1 text-sm">
          {activeLines.map((row) => (
            <li key={row.id}>
              {row.sizeLabel} · {(row.quantityIssued ?? 0).toLocaleString('en-IN')} bags
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Source lots</h3>
        <ul className="text-muted-foreground space-y-1 text-sm">
          {takenAllocations.map((row) => (
            <li key={`${row.sourceType}:${row.sourceLotId}`}>
              {row.sourceType === 'storage_to_shed' ? 'STS' : 'DES'} #{row.passNumber} ·{' '}
              {row.varietyLabel} / {row.sizeLabel} · {row.quantity.toLocaleString('en-IN')} bags
            </li>
          ))}
        </ul>
      </div>

      {values.remarks.trim() ? (
        <p className="text-muted-foreground text-sm">
          Remarks: <span className="text-foreground">{values.remarks.trim()}</span>
        </p>
      ) : null}
    </div>
  )
}

function ReviewItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {label}
      </p>
      <p className="text-sm font-semibold">{value || '—'}</p>
    </div>
  )
}
