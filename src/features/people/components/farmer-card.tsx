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
import { formatInr } from '@/features/finances/shared/format-currency'
import type { FarmerStorageLink } from '@/features/people/types'
import { initialsFromName } from '@/lib/initials'
import { pressScaleRow, tapSpring } from '@/lib/motion'
import { cn } from '@/lib/utils'

export function FarmerCard({ farmer }: { farmer: FarmerStorageLink }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        data-motion-press=""
        className="select-none"
        whileTap={{ scale: pressScaleRow }}
        transition={tapSpring}
      >
        <Link
          to="/people/$id"
          params={{ id: farmer._id }}
          preload="intent"
          className="block rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Card size="sm" className="card-hover border-border/60 overflow-hidden">
            <CardHeader>
              <div className="min-w-0">
                <CardTitle className="leading-snug">{farmer.name}</CardTitle>
                <CardDescription>Account #{farmer.accountNumber}</CardDescription>
              </div>
              <CardAction>
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                    {initialsFromName(farmer.name)}
                  </AvatarFallback>
                </Avatar>
              </CardAction>
            </CardHeader>
            <CardContent className="text-muted-foreground flex flex-col gap-1.5">
              <p className="flex min-w-0 items-center gap-2">
                <PhoneIcon className="size-3.5 shrink-0" />
                <span className="truncate">{farmer.mobileNumber}</span>
              </p>
              <p className="flex min-w-0 items-center gap-2">
                <MapPinIcon className="size-3.5 shrink-0" />
                <span className="truncate">{farmer.address}</span>
              </p>
            </CardContent>
            <CardFooter className="justify-between gap-3">
              <Badge
                variant="ghost"
                className={cn(
                  'hover:bg-primary/10 hover:text-primary',
                  farmer.isActive
                    ? 'bg-primary/10 text-primary'
                    : 'bg-muted text-muted-foreground hover:bg-muted hover:text-muted-foreground',
                )}
              >
                {farmer.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <p className="text-sm font-medium tabular-nums">
                {formatInr(farmer.costPerBag)}
                <span className="text-muted-foreground font-normal">
                  {' '}
                  / {farmer.rateUnit ?? 'bag'}
                </span>
              </p>
            </CardFooter>
          </Card>
        </Link>
      </motion.div>
    </MotionConfig>
  )
}
