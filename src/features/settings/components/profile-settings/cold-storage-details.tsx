import { PencilIcon } from 'lucide-react'
import { useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { EditColdStorageDialog } from '@/features/settings/components/profile-settings/edit-cold-storage-dialog'
import { ChambersSection } from '@/features/settings/components/profile-settings/chambers-section'
import type { ColdStorageFeature, FacilityProfile } from '@/features/settings/types'

const featureLabels: Record<ColdStorageFeature, string> = {
  FINANCES: 'Finances',
  SHED: 'Shed',
  RBAC: 'RBAC',
}

const capacityFormatter = new Intl.NumberFormat('en-IN')

function mark(name: string) {
  const letter = name.trim().charAt(0)
  return letter ? letter.toUpperCase() : '?'
}

function Fact({
  label,
  value,
  valueClassName,
}: {
  label: string
  value: string
  valueClassName?: string
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className={`text-sm font-medium ${valueClassName ?? ''}`}>{value}</dd>
    </div>
  )
}

function ColdStorageBody({
  storage,
  organizationId,
}: {
  storage: FacilityProfile
  organizationId: string
}) {
  const [editing, setEditing] = useState(false)

  return (
    <div className="flex flex-col gap-4">
      <Card className="border-border/60">
        <CardHeader className="border-b">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar size="lg">
              {storage.logo ? <AvatarImage src={storage.logo} alt="" /> : null}
              <AvatarFallback className="bg-primary text-primary-foreground">
                {mark(storage.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <CardTitle className="truncate">{storage.name}</CardTitle>
              <CardDescription className="truncate">{storage.slug}</CardDescription>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="outline">{storage.plan}</Badge>
                <Badge variant={storage.status ? 'secondary' : 'outline'}>
                  {storage.status ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
          </div>
          <CardAction className="self-center">
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <PencilIcon />
              Edit
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-6 sm:grid-cols-2">
            <Fact label="Address" value={storage.address || '—'} />
            <Fact
              label="Capacity"
              value={capacityFormatter.format(storage.capacity)}
              valueClassName="tabular-nums"
            />
          </dl>
        </CardContent>
        <CardFooter className="flex-col items-start gap-2 border-t">
          <p className="text-muted-foreground text-xs">Modules</p>
          {storage.enabledFeatures.length === 0 ? (
            <p className="text-muted-foreground text-sm">No modules enabled</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {storage.enabledFeatures.map((feature) => (
                <Badge key={feature} variant="secondary">
                  {featureLabels[feature]}
                </Badge>
              ))}
              {storage.potatoTradingEnabled ? (
                <Badge variant="secondary">Potato trading</Badge>
              ) : null}
            </div>
          )}
        </CardFooter>
      </Card>

      <EditColdStorageDialog
        key={`${storage.name}\0${storage.logo ?? ''}\0${storage.address}\0${storage.capacity}`}
        organizationId={organizationId}
        storage={storage}
        open={editing}
        onOpenChange={setEditing}
      />

      <ChambersSection organizationId={organizationId} />
    </div>
  )
}

export function ColdStorageDetails({
  storage,
  organizationId,
}: {
  storage: FacilityProfile
  organizationId: string
}) {
  return <ColdStorageBody storage={storage} organizationId={organizationId} />
}
