import { Link } from '@tanstack/react-router'
import {
  BookOpenIcon,
  MapPinIcon,
  MoreHorizontal,
  PencilIcon,
  PhoneIcon,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { DEFAULT_FINANCES_PERIOD } from '@/features/finances/shared/constants'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { TradingLedger } from '@/features/trading/api.ts'
import type { PartyTradeSummary } from '@/features/trading/ledger-profile-summary.ts'
import { formatBags, tradingBalanceLabel } from '@/features/trading/linking.ts'
import { initialsFromName } from '@/lib/initials'
import { cn } from '@/lib/utils'

const SUMMARY_CELLS: Array<{
  key: keyof PartyTradeSummary
  label: string
  kind: 'money' | 'bags'
}> = [
  { key: 'purchasedAmount', label: 'Total purchased', kind: 'money' },
  { key: 'soldAmount', label: 'Total sold', kind: 'money' },
  { key: 'purchasedBags', label: 'Stock purchased', kind: 'bags' },
  { key: 'soldBags', label: 'Stock sold', kind: 'bags' },
  { key: 'yetToReceive', label: 'Yet to receive', kind: 'bags' },
  { key: 'yetToDispatch', label: 'Yet to dispatch', kind: 'bags' },
]

export function TradingLedgerProfileHeader({
  ledger,
  summary,
  summaryPending,
  onEdit,
  onDelete,
}: {
  ledger: TradingLedger
  summary: PartyTradeSummary | undefined
  summaryPending: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const phoneDisplay = ledger.phone?.trim() || undefined
  const addressDisplay = ledger.address.trim() || undefined

  return (
    <Card>
      <CardHeader>
        <div className="flex min-w-0 items-start gap-3">
          <Avatar className="size-14">
            <AvatarFallback className="bg-primary text-primary-foreground font-heading text-base font-semibold">
              {initialsFromName(ledger.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate text-xl font-semibold" title={ledger.name}>
              <h1 className="truncate">{ledger.name}</h1>
            </CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Badge
                variant="ghost"
                className={cn(
                  ledger.active
                    ? 'bg-primary/10 text-primary'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {ledger.active ? 'Active' : 'Inactive'}
              </Badge>
              {phoneDisplay ? (
                <a
                  href={`tel:${phoneDisplay}`}
                  className="hover:text-foreground inline-flex items-center gap-1.5"
                >
                  <PhoneIcon className="size-3.5 shrink-0" aria-hidden />
                  <span className="tabular-nums">{phoneDisplay}</span>
                </a>
              ) : null}
              {addressDisplay ? (
                <span
                  className="inline-flex max-w-full min-w-0 items-center gap-1.5 sm:max-w-xs"
                  title={addressDisplay}
                >
                  <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{addressDisplay}</span>
                </span>
              ) : null}
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Actions for ${ledger.name}`}
                />
              }
            >
              <MoreHorizontal />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <PencilIcon />
                Edit ledger
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                Delete ledger
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">
        <Button
          nativeButton={false}
          variant="outline"
          size="sm"
          className="gap-1.5"
          render={
            <Link
              to="/trading/books/ledgers/$id"
              params={{ id: ledger.companyLedgerId }}
              search={{ period: DEFAULT_FINANCES_PERIOD }}
            />
          }
        >
          <BookOpenIcon className="text-primary" aria-hidden />
          View statement
        </Button>
        <p className="text-sm">
          <span className="text-muted-foreground">Outstanding </span>
          <span className="font-medium tabular-nums">
            {tradingBalanceLabel(ledger.balance)}
          </span>
        </p>
      </CardContent>
      <Separator />
      <CardFooter className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {summaryPending && !summary
          ? SUMMARY_CELLS.map((cell) => (
              <div key={cell.key} className="space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))
          : SUMMARY_CELLS.map((cell) => (
              <StatCell
                key={cell.key}
                label={cell.label}
                value={
                  cell.kind === 'money'
                    ? formatInr(summary?.[cell.key] ?? 0)
                    : formatBags(summary?.[cell.key] ?? 0)
                }
              />
            ))}
      </CardFooter>
    </Card>
  )
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      <p className="text-sm font-medium break-words tabular-nums">{value}</p>
    </div>
  )
}
