import { Badge } from '@/components/ui/badge'
import {
  isAbnormalBalance,
  ledgerKindLabel,
} from '@/features/finances/mappers/map-ledger'
import { formatBalance } from '@/features/finances/shared/format-currency'
import type { Ledger } from '@/features/finances/types'
import { cn } from '@/lib/utils'

export function LedgerKindBadge({ ledger }: { ledger: Ledger }) {
  const kind = ledgerKindLabel(ledger)
  return (
    <span className="flex items-center gap-1">
      {kind === 'Custom' ? (
        <span className="text-muted-foreground text-xs">Custom</span>
      ) : (
        <Badge variant="secondary" className="font-normal">
          {kind}
        </Badge>
      )}
      {!ledger.active ? (
        <Badge variant="outline" className="font-normal">
          Inactive
        </Badge>
      ) : null}
    </span>
  )
}

export function LedgerBalance({ ledger, className }: { ledger: Ledger; className?: string }) {
  return (
    <span
      className={cn(
        'font-semibold tabular-nums',
        isAbnormalBalance(ledger) && 'text-destructive',
        className,
      )}
    >
      {formatBalance(ledger.balance, ledger.balanceSide)}
    </span>
  )
}
