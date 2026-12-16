import { CopyIcon, Layers3Icon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/components/ui/toast'
import { ChamberFormDialog } from '@/features/settings/components/profile-settings/chamber-form-dialog'
import { FloorFormDialog } from '@/features/settings/components/profile-settings/floor-form-dialog'
import {
  RemoveLayoutDialog,
  type LayoutRemoval,
} from '@/features/settings/components/profile-settings/remove-layout-dialog'
import { ChambersSectionSkeleton } from '@/features/settings/components/profile-settings-page-skeleton'
import { useChambers, useDuplicateChamber } from '@/features/settings/hooks/use-chambers'
import type { Chamber, ChamberWithFloors, Floor } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const capacityFormatter = new Intl.NumberFormat('en-IN')

function placeName(name: string | null, fallback: string) {
  const trimmed = name?.trim()
  return trimmed ? trimmed : fallback
}

function ChambersEmpty() {
  return (
    <div className="border-border flex w-full flex-col items-center justify-center gap-4 rounded-2xl border border-dashed p-8 text-center">
      <div className="flex max-w-sm flex-col items-center gap-2">
        <div className="bg-muted text-foreground mb-2 flex size-10 items-center justify-center rounded-xl">
          <Layers3Icon className="size-5" aria-hidden />
        </div>
        <p className="font-heading text-lg font-medium tracking-tight">No chambers</p>
        <p className="text-muted-foreground text-sm/relaxed">
          Add chambers and floors to model your storage layout.
        </p>
      </div>
    </div>
  )
}

function LayoutValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-sm leading-snug font-medium">{label}</p>
      <p className="bg-input/50 flex h-9 min-w-0 items-center rounded-3xl px-3 text-sm">
        <span className="truncate">{value}</span>
      </p>
    </div>
  )
}

function duplicateErrorTitle(error: unknown) {
  if (error instanceof ApiError && error.code === 'name_taken') return 'Name already used'
  return 'Could not duplicate chamber'
}

function duplicateErrorDescription(error: unknown) {
  if (error instanceof ApiError && error.message) return error.message
  return 'Could not duplicate this chamber.'
}

type FloorDraft = {
  chamberId: string
  floor: Floor | null
}

type FloorRowProps = {
  chamberIndex: number
  floor: Floor
  floorIndex: number
  onEdit: () => void
  onRemove: () => void
}

function FloorRow({ chamberIndex, floor, floorIndex, onEdit, onRemove }: FloorRowProps) {
  const floorLabel = placeName(floor.name, 'this floor')
  const capacityValue = floor.active
    ? capacityFormatter.format(floor.capacity)
    : `${capacityFormatter.format(floor.capacity)} · Inactive`

  const actions = (
    <div className="flex shrink-0 items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 shrink-0"
        aria-label={`Edit ${floorLabel}`}
        onClick={onEdit}
      >
        <PencilIcon className="size-4" aria-hidden />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 shrink-0"
        aria-label={`Remove floor ${floorIndex + 1} from chamber ${chamberIndex + 1}`}
        onClick={onRemove}
      >
        <Trash2Icon className="size-4" aria-hidden />
      </Button>
    </div>
  )

  return (
    <>
      {/* Mobile: actions top-right; name | capacity on one row */}
      <div className="flex flex-col gap-3 sm:hidden">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm leading-snug font-medium">Floor {floorIndex + 1}</p>
          {actions}
        </div>
        <div className="grid grid-cols-2 items-end gap-3">
          <LayoutValue label="Floor name" value={placeName(floor.name, 'Unnamed')} />
          <LayoutValue label="Capacity" value={capacityValue} />
        </div>
      </div>

      {/* Desktop: name | capacity | actions */}
      <div className="hidden items-end gap-4 sm:grid sm:grid-cols-[1fr_1fr_auto]">
        <LayoutValue label="Floor name" value={placeName(floor.name, 'Unnamed')} />
        <LayoutValue label="Capacity" value={capacityValue} />
        {actions}
      </div>
    </>
  )
}

export function ChambersSection({ organizationId }: { organizationId: string }) {
  const chambersQuery = useChambers(organizationId)
  const groups = chambersQuery.data ?? []
  const duplicateChamber = useDuplicateChamber(organizationId)
  const [creatingChamber, setCreatingChamber] = useState(false)
  const [editingChamber, setEditingChamber] = useState<Chamber | null>(null)
  const [floorDraft, setFloorDraft] = useState<FloorDraft | null>(null)
  const [removing, setRemoving] = useState<LayoutRemoval | null>(null)

  if (chambersQuery.isPending) {
    return <ChambersSectionSkeleton />
  }

  async function handleDuplicate(source: ChamberWithFloors) {
    try {
      const result = await duplicateChamber.mutateAsync(source)
      toast.add({
        type: 'success',
        title: 'Chamber duplicated',
        description: `${placeName(result.chamber.name, 'Chamber')} added with ${result.floors.length} ${result.floors.length === 1 ? 'floor' : 'floors'}.`,
      })
    } catch (error) {
      toast.add({
        type: 'error',
        title: duplicateErrorTitle(error),
        description: duplicateErrorDescription(error),
      })
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-semibold">
            <Layers3Icon className="text-primary size-4" aria-hidden />
            Chambers
          </CardTitle>
          <CardDescription>
            Chambers and floors used as stock locations in this cold storage.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {groups.length === 0 ? (
              <ChambersEmpty />
            ) : (
              groups.map(({ chamber, floors }, chamberIndex) => {
                const totalCapacity = floors.reduce((sum, floor) => sum + floor.capacity, 0)
                const chamberLabel = placeName(chamber.name, 'this chamber')
                const canDuplicate = floors.length > 0
                const isDuplicating =
                  duplicateChamber.isPending &&
                  duplicateChamber.variables?.chamber.id === chamber.id

                return (
                  <div
                    key={chamber.id}
                    className="border-border flex flex-col gap-4 rounded-xl border p-4 sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <p className="font-heading text-foreground text-sm font-semibold">
                          Chamber {chamberIndex + 1}
                        </p>
                        <Badge variant="secondary">
                          {floors.length} {floors.length === 1 ? 'floor' : 'floors'}
                        </Badge>
                        {chamber.active ? null : <Badge variant="outline">Inactive</Badge>}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <p className="text-muted-foreground hidden text-sm sm:block">
                          Total capacity:
                          <span className="ml-1 tabular-nums">
                            {capacityFormatter.format(totalCapacity)}
                          </span>
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-9 shrink-0"
                          aria-label={
                            canDuplicate
                              ? `Duplicate ${chamberLabel}`
                              : 'Add a floor before duplicating'
                          }
                          title={
                            canDuplicate
                              ? `Duplicate ${chamberLabel}`
                              : 'Add a floor before duplicating'
                          }
                          disabled={!canDuplicate || duplicateChamber.isPending}
                          onClick={() => handleDuplicate({ chamber, floors })}
                        >
                          <CopyIcon className="size-4" aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-9 shrink-0"
                          aria-label={`Edit ${chamberLabel}`}
                          onClick={() => setEditingChamber(chamber)}
                        >
                          <PencilIcon className="size-4" aria-hidden />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="size-9 shrink-0"
                          aria-label={`Remove ${chamberLabel}`}
                          onClick={() =>
                            setRemoving({
                              kind: 'chamber',
                              chamberId: chamber.id,
                              label: chamberLabel,
                            })
                          }
                        >
                          <Trash2Icon className="size-4" aria-hidden />
                        </Button>
                      </div>
                    </div>

                    <p className="text-muted-foreground text-sm sm:hidden">
                      Total capacity:
                      <span className="ml-1 tabular-nums">
                        {capacityFormatter.format(totalCapacity)}
                      </span>
                    </p>

                    <LayoutValue label="Chamber name" value={placeName(chamber.name, 'Unnamed')} />

                    <Separator />

                    <div className="flex flex-col gap-3">
                      {floors.length === 0 ? (
                        <p className="text-muted-foreground text-sm">
                          Add at least one floor for this chamber.
                        </p>
                      ) : (
                        floors.map((floor, floorIndex) => (
                          <div key={floor.id} className="flex flex-col gap-3">
                            <FloorRow
                              chamberIndex={chamberIndex}
                              floor={floor}
                              floorIndex={floorIndex}
                              onEdit={() => setFloorDraft({ chamberId: chamber.id, floor })}
                              onRemove={() =>
                                setRemoving({
                                  kind: 'floor',
                                  chamberId: chamber.id,
                                  floorId: floor.id,
                                  label: placeName(floor.name, 'this floor'),
                                })
                              }
                            />
                            {floorIndex < floors.length - 1 ? (
                              <Separator className="sm:hidden" />
                            ) : null}
                          </div>
                        ))
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto"
                        onClick={() => setFloorDraft({ chamberId: chamber.id, floor: null })}
                      >
                        <PlusIcon aria-hidden />
                        Add floor
                      </Button>
                    </div>

                    {isDuplicating ? (
                      <p className="text-muted-foreground text-sm">Duplicating chamber…</p>
                    ) : null}
                  </div>
                )
              })
            )}

            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setCreatingChamber(true)}
            >
              <PlusIcon aria-hidden />
              Add chamber
            </Button>
          </div>
        </CardContent>
      </Card>

      <ChamberFormDialog
        key={editingChamber?.id ?? (creatingChamber ? 'create' : 'closed')}
        organizationId={organizationId}
        chamber={editingChamber}
        open={creatingChamber || editingChamber !== null}
        onOpenChange={(open) => {
          if (open) return
          setCreatingChamber(false)
          setEditingChamber(null)
        }}
      />
      {floorDraft ? (
        <FloorFormDialog
          key={`${floorDraft.chamberId}:${floorDraft.floor?.id ?? 'create'}`}
          organizationId={organizationId}
          chamberId={floorDraft.chamberId}
          floor={floorDraft.floor}
          open
          onOpenChange={(open) => {
            if (!open) setFloorDraft(null)
          }}
        />
      ) : null}
      <RemoveLayoutDialog
        organizationId={organizationId}
        target={removing}
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      />
    </>
  )
}
