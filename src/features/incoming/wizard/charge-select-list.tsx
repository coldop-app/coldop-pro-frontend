import { CheckIcon } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'
import { pressScaleRow, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { formatInr } from '@/features/finances/shared/format-currency'
import {
  sumSelectableChargeRates,
  type SelectableCharge,
} from '@/features/incoming/wizard/sample-charges'

type ChargeSelectListProps = {
  items: readonly SelectableCharge[]
  selectedIds: readonly string[]
  onChange: (selectedIds: string[]) => void
  emptyHint?: string
  className?: string
}

function toggleId(selectedIds: readonly string[], id: string): string[] {
  return selectedIds.includes(id)
    ? selectedIds.filter((value) => value !== id)
    : [...selectedIds, id]
}

export function ChargeSelectList({
  items,
  selectedIds,
  onChange,
  emptyHint = 'No items selected — you can continue.',
  className,
}: ChargeSelectListProps) {
  const selectedCount = selectedIds.length
  const selectedRateTotal = sumSelectableChargeRates(
    items.filter((item) => selectedIds.includes(item.id)),
  )

  return (
    <MotionConfig reducedMotion="user">
    <div className={cn('space-y-4', className)}>
      <ul className="flex flex-col gap-2.5" role="listbox" aria-multiselectable>
        {items.map((item) => {
          const selected = selectedIds.includes(item.id)
          return (
            <motion.li
              key={item.id}
              data-motion-press=""
              whileTap={{ scale: pressScaleRow }}
              transition={tapSpring}
            >
              <button
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => onChange(toggleId(selectedIds, item.id))}
                className={cn(
                  'border-border/60 bg-card flex w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors',
                  'hover:bg-muted/40 focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
                  selected && 'border-primary/40 bg-primary/5 ring-primary/20 ring-1',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors',
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input bg-background',
                  )}
                  aria-hidden
                >
                  {selected ? <CheckIcon className="size-3.5" /> : null}
                </span>
                <span className="min-w-0 flex-1 space-y-0.5">
                  <span className="text-foreground flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold leading-snug">{item.label}</span>
                    <span className="text-foreground shrink-0 text-sm font-semibold tabular-nums">
                      {formatInr(item.amount ?? item.rate)}
                    </span>
                  </span>
                  <span className="text-muted-foreground flex items-start justify-between gap-3 text-xs">
                    <span className="leading-snug">
                      {item.description ?? item.category}
                      {item.amount != null ? ` · ${formatInr(item.rate)} ${item.unit}` : ''}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {item.amount != null ? 'amount' : item.unit}
                    </span>
                  </span>
                </span>
              </button>
            </motion.li>
          )
        })}
      </ul>

      <div className="border-border/50 bg-muted/20 sticky bottom-0 rounded-xl border px-4 py-3">
        {selectedCount === 0 ? (
          <p className="text-muted-foreground text-sm">{emptyHint}</p>
        ) : (
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="text-muted-foreground">
              {selectedCount.toLocaleString('en-IN')} selected
            </span>
            <span className="font-semibold tabular-nums">{formatInr(selectedRateTotal)}</span>
          </div>
        )}
      </div>
    </div>
    </MotionConfig>
  )
}
