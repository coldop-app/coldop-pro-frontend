import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

import { Button } from '@/components/ui/button'
import { VoucherRowActions } from '@/features/finances/components/voucher-tab/voucher-row-actions'
import { formatDateKey } from '@/features/finances/shared/date-keys'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { Voucher } from '@/features/finances/types'

const PAGE_SIZE = 10

type VoucherMobileListProps = {
  data: Voucher[]
  onEdit: (voucher: Voucher) => void
  onCancel: (voucher: Voucher) => void
}

export function VoucherMobileList({ data, onEdit, onCancel }: VoucherMobileListProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const sorted = useMemo(
    () =>
      [...data].sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.voucherNo.localeCompare(a.voucherNo, 'en', { numeric: true }),
      ),
    [data],
  )

  const visible = sorted.slice(0, visibleCount)
  const hasMore = visibleCount < sorted.length

  if (sorted.length === 0) {
    return <p className="text-muted-foreground py-10 text-center text-sm">No vouchers found.</p>
  }

  return (
    <div className="flex flex-col gap-3 pb-24">
      <AnimatePresence initial={false}>
        {visible.map((voucher) => (
          <motion.article
            key={voucher.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="border-border bg-card flex flex-col gap-2 rounded-2xl border p-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono font-medium">{voucher.voucherNo}</p>
                <p className="text-muted-foreground text-xs font-semibold tabular-nums">
                  {formatDateKey(voucher.date)}
                </p>
              </div>
              <p className="shrink-0 text-base font-semibold tabular-nums">
                {formatInr(voucher.amount)}
              </p>
            </div>

            <p className="text-sm">
              <span>{voucher.debit}</span>
              <span className="text-muted-foreground mx-1.5">→</span>
              <span>{voucher.credit}</span>
            </p>

            {voucher.narration ? (
              <p className="text-muted-foreground line-clamp-2 text-sm">{voucher.narration}</p>
            ) : null}

            <div className="flex min-h-8 items-center justify-end gap-1 pt-1">
              <VoucherRowActions
                voucher={voucher}
                size="icon-sm"
                onEdit={onEdit}
                onCancel={onCancel}
              />
            </div>
          </motion.article>
        ))}
      </AnimatePresence>

      {hasMore ? (
        <Button
          type="button"
          variant="outline"
          className="h-11 w-full rounded-2xl"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
        >
          Show more
        </Button>
      ) : null}
    </div>
  )
}
