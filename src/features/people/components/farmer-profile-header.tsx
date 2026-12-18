import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  BoxesIcon,
  MapPinIcon,
  PencilIcon,
  PhoneIcon,
  WalletIcon,
  type LucideIcon,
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
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { formatInr } from '@/features/finances/shared/format-currency'
import type { FarmerDetail, FarmerStats } from '@/features/people/types'
import { initialsFromName } from '@/lib/initials'
import { cn } from '@/lib/utils'

const bagCountFormatter = new Intl.NumberFormat('en-IN')

type ProfileAction = {
  label: string
  icon: LucideIcon
}

type BagStat = {
  label: string
  gatePasses: number
  bags: number
  transferBags: number
  icon: LucideIcon
  tone: 'primary' | 'muted'
}

const PLACEHOLDER_ACTIONS: ProfileAction[] = [
  { label: 'Finances', icon: WalletIcon },
]

function comingSoon() {
  toast.add({ title: 'Coming soon' })
}

export function FarmerProfileHeader({
  farmer,
  stats,
  statsPending,
  onStockLedgerClick,
  onFinancialLedgerClick,
}: {
  farmer: FarmerDetail
  stats: FarmerStats | undefined
  statsPending: boolean
  onStockLedgerClick: () => void
  onFinancialLedgerClick: () => void
}) {
  const phoneDisplay = farmer.phoneNumber?.trim() || undefined
  const addressDisplay = farmer.address?.trim() || undefined

  const bagStats: BagStat[] = [
    {
      label: 'Incoming',
      gatePasses: stats?.incoming.gatePasses ?? 0,
      bags: stats?.incoming.bags ?? 0,
      transferBags: stats?.incoming.internalBags ?? 0,
      icon: ArrowDownLeftIcon,
      tone: 'primary',
    },
    {
      label: 'Outgoing',
      gatePasses: stats?.outgoing.gatePasses ?? 0,
      bags: stats?.outgoing.bags ?? 0,
      transferBags: stats?.outgoing.internalBags ?? 0,
      icon: ArrowUpRightIcon,
      tone: 'muted',
    },
  ]

  return (
    <Card>
      <CardHeader>
        <div className="flex min-w-0 items-start gap-3">
          <Avatar className="size-14">
            <AvatarFallback className="bg-primary text-primary-foreground font-heading text-base font-semibold">
              {initialsFromName(farmer.localName)}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate text-xl font-semibold" title={farmer.localName}>
              <h1 className="truncate">{farmer.localName}</h1>
            </CardTitle>

            <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Badge variant="secondary" className="font-normal tabular-nums">
                Account #{farmer.accountNumber}
              </Badge>

              {farmer.rate != null && farmer.rateUnit ? (
                <span className="text-foreground tabular-nums">
                  <span className="text-primary font-medium">
                    {formatInr(farmer.rate)}
                  </span>
                  <span> / {farmer.rateUnit}</span>
                </span>
              ) : null}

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
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Edit farmer"
            onClick={comingSoon}
          >
            <PencilIcon aria-hidden />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-wrap gap-2">
        {PLACEHOLDER_ACTIONS.map((action) => {
          const Icon = action.icon
          return (
            <Button
              key={action.label}
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={comingSoon}
            >
              <Icon className="text-primary" aria-hidden />
              {action.label}
            </Button>
          )
        })}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={onFinancialLedgerClick}
        >
          <BookOpenIcon className="text-primary" aria-hidden />
          View Financial Ledger
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={onStockLedgerClick}
        >
          <BoxesIcon className="text-primary" aria-hidden />
          View Stock Ledger
        </Button>
      </CardContent>

      <Separator />

      <CardFooter className="grid grid-cols-2 gap-4">
        {statsPending && !stats
          ? ['incoming', 'outgoing'].map((key) => (
              <div key={key} className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="size-8 rounded-md" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))
          : bagStats.map((stat) => (
              <BagStatCell key={stat.label} stat={stat} />
            ))}
      </CardFooter>
    </Card>
  )
}

function BagStatCell({ stat }: { stat: BagStat }) {
  const Icon = stat.icon
  const gatePassLabel = stat.gatePasses === 1 ? 'gate pass' : 'gate passes'

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <div
          className={cn(
            'flex size-8 items-center justify-center rounded-md',
            stat.tone === 'primary'
              ? 'bg-primary/10 text-primary'
              : 'bg-muted text-muted-foreground',
          )}
        >
          <Icon className="size-4" aria-hidden />
        </div>
        <span className="text-muted-foreground text-xs font-medium">
          {stat.label}
        </span>
      </div>

      <div className="text-foreground space-y-0.5 tabular-nums">
        <p className="text-sm font-medium">
          {bagCountFormatter.format(stat.gatePasses)} {gatePassLabel}
        </p>
        <p className="text-muted-foreground text-sm">
          {bagCountFormatter.format(stat.bags)} bags
        </p>
        <p className="text-muted-foreground text-sm">
          {bagCountFormatter.format(stat.transferBags)} bags (internal)
        </p>
      </div>
    </div>
  )
}
