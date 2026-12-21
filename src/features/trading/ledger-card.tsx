import { Link } from '@tanstack/react-router'
import { MapPinIcon, PhoneIcon } from 'lucide-react'
import { motion, MotionConfig } from 'motion/react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { TradingLedger } from '@/features/trading/api.ts'
import { formatBags, tradingBalanceLabel } from '@/features/trading/linking.ts'
import { initialsFromName } from '@/lib/initials'
import { pressScaleRow, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function TradingLedgerCard({
  ledger,
  remainingReceive,
  remainingSend,
}: {
  ledger: TradingLedger
  remainingReceive: number
  remainingSend: number
}) {
  const hasWork = remainingReceive > 0 || remainingSend > 0

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        data-motion-press=""
        className="select-none"
        whileTap={{ scale: pressScaleRow }}
        transition={tapSpring}
      >
        <Link
          to="/trading/ledgers/$id"
          params={{ id: ledger.id }}
          preload={false}
          className="block rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card size="sm" className="card-hover border-border/60 overflow-hidden">
            <CardHeader>
              <div className="min-w-0">
                <CardTitle className="leading-snug">{ledger.name}</CardTitle>
                <CardDescription className="tabular-nums">
                  {tradingBalanceLabel(ledger.balance)}
                </CardDescription>
              </div>
              <CardAction>
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                    {initialsFromName(ledger.name)}
                  </AvatarFallback>
                </Avatar>
              </CardAction>
            </CardHeader>
            <CardContent className="text-muted-foreground flex flex-col gap-1.5">
              <p className="flex min-w-0 items-center gap-2">
                <PhoneIcon className="size-3.5 shrink-0" />
                <span className="truncate">{ledger.phone ?? 'No phone'}</span>
              </p>
              <p className="flex min-w-0 items-center gap-2">
                <MapPinIcon className="size-3.5 shrink-0" />
                <span className="truncate">{ledger.address.trim() || 'No address'}</span>
              </p>
            </CardContent>
            <CardFooter className="justify-between gap-3">
              <Badge
                variant="ghost"
                className={cn(
                  'hover:bg-primary/10 hover:text-primary',
                  ledger.active
                    ? 'bg-primary/10 text-primary'
                    : 'bg-muted text-muted-foreground hover:bg-muted hover:text-muted-foreground',
                )}
              >
                {ledger.active ? 'Active' : 'Inactive'}
              </Badge>
              {hasWork ? (
                <div className="flex min-w-0 flex-wrap justify-end gap-1.5">
                  {remainingReceive > 0 ? (
                    <Badge variant="outline">{formatBags(remainingReceive)} to receive</Badge>
                  ) : null}
                  {remainingSend > 0 ? (
                    <Badge variant="outline">{formatBags(remainingSend)} to send</Badge>
                  ) : null}
                </div>
              ) : (
                <p className="text-muted-foreground text-xs">Nothing pending</p>
              )}
            </CardFooter>
          </Card>
        </Link>
      </motion.div>
    </MotionConfig>
  )
}
