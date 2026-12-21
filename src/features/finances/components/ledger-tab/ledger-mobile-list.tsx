import { useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'

import { Button } from '@/components/ui/button'
import { LedgerStatementLink } from '@/features/finances/components/ledger-statement-link'
import { LedgerBalance, LedgerKindBadge } from '@/features/finances/components/ledger-tab/ledger-badges'
import { useFinancesContext } from '@/features/finances/hooks/finances-context'
import { canDeleteLedger, canEditLedger } from '@/features/finances/mappers/map-ledger'
import type { FinancesPeriod } from '@/features/finances/search'
import type { Ledger } from '@/features/finances/types'

const PAGE_SIZE = 10

type LedgerMobileListProps = {
  data: Ledger[]
  period: FinancesPeriod
  onEdit: (ledger: Ledger) => void
  onDelete: (ledger: Ledger) => void
}

export function LedgerMobileList({ data, period, onEdit, onDelete }: LedgerMobileListProps) {
  const { readOnly } = useFinancesContext()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const sorted = useMemo(
    () => [...data].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    [data],
  )
  const visible = sorted.slice(0, visibleCount)
  const hasMore = visibleCount < sorted.length

  if (sorted.length === 0) {
    return <p className="text-muted-foreground py-10 text-center text-sm">No ledgers found.</p>
  }

  return (
    <div className="flex flex-col gap-3 pb-24">
      <AnimatePresence initial={false}>
        {visible.map((ledger) => (
          <motion.article
            key={ledger.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="border-border bg-card flex flex-col gap-2 rounded-2xl border p-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <LedgerStatementLink
                  ledgerId={ledger.id}
                  period={period}
                  className="text-primary font-medium hover:underline"
                >
                  {ledger.name}
                </LedgerStatementLink>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {ledger.type} · {ledger.subType} · {ledger.category}
                </p>
              </div>
              <LedgerBalance ledger={ledger} className="shrink-0 text-base" />
            </div>

            <div className="flex items-center justify-between gap-2">
              <LedgerKindBadge ledger={ledger} />
              {readOnly ? null : (
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={!canEditLedger(ledger)}
                    aria-label={`Edit ledger ${ledger.name}`}
                    onClick={() => onEdit(ledger)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-muted-foreground hover:text-destructive"
                    disabled={!canDeleteLedger(ledger)}
                    aria-label={`Delete ledger ${ledger.name}`}
                    onClick={() => onDelete(ledger)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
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
