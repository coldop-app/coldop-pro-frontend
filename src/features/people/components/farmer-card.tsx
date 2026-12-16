import { MapPinIcon, PhoneIcon, UserIcon } from 'lucide-react'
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
import { cn } from '@/lib/utils'

export function FarmerCard({ farmer }: { farmer: FarmerStorageLink }) {
  return (
    <Card size="sm" className="card-hover border-border/60 overflow-hidden">
      <CardHeader>
        <div className="min-w-0">
          <CardTitle className="leading-snug">{farmer.name}</CardTitle>
          <CardDescription>Account #{farmer.accountNumber}</CardDescription>
        </div>
        <CardAction>
          <span className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-full">
            <UserIcon className="size-4" />
          </span>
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
  )
}
