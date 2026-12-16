import { LoaderCircleIcon, PlusIcon, SaveIcon, SproutIcon, Trash2Icon } from 'lucide-react'
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/components/ui/toast'
import {
  useCommodities,
  useCreateCommodity,
  useCreateCommoditySize,
  useCreateCommodityVariety,
  useDeleteCommodity,
  useDeleteCommoditySize,
  useDeleteCommodityVariety,
  useUpdateCommodity,
  useUpdateCommoditySize,
  useUpdateCommodityVariety,
} from '@/features/settings/hooks/use-commodities'
import type { Commodity, CommoditySize, CommodityVariety } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const FacilityOrgIdContext = createContext<string>('')

function useFacilityOrgId() {
  return useContext(FacilityOrgIdContext)
}

const errorTitles: Record<string, string> = {
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Not found',
  no_active_facility: 'Choose a cold storage',
  name_taken: 'Name already used',
}

type Removal =
  | { kind: 'commodity'; id: string; label: string }
  | { kind: 'variety'; commodityId: string; id: string; label: string }
  | { kind: 'size'; commodityId: string; id: string; label: string }

function errorTitle(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.code && errorTitles[error.code]) {
    return errorTitles[error.code]
  }
  return fallback
}

function errorDescription(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.message) return error.message
  return fallback
}

function failureMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError && error.message) return error.message
  return fallback
}

function NameField({
  saved,
  pending,
  label,
  saveLabel,
  removeLabel,
  onSave,
  onRemove,
}: {
  saved: string
  pending: boolean
  label: string
  saveLabel: string
  removeLabel?: string
  onSave: (name: string) => Promise<unknown>
  onRemove?: () => void
}) {
  const [value, setValue] = useState(saved)
  const [savedName, setSavedName] = useState(saved)
  const [rowError, setRowError] = useState<string | null>(null)
  const trimmed = value.trim()
  const canSave = trimmed.length > 0 && trimmed !== saved && !pending

  if (saved !== savedName) {
    setSavedName(saved)
    if (trimmed === savedName || trimmed === saved) {
      setValue(saved)
      setRowError(null)
    }
  }

  async function commit() {
    if (!canSave) return
    try {
      await onSave(trimmed)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'name_taken') {
        setRowError(failureMessage(error, 'This name is already used.'))
        return
      }
      toast.add({ type: 'error', title: failureMessage(error, 'Could not save') })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Input
          value={value}
          disabled={pending}
          aria-invalid={rowError ? true : undefined}
          aria-label={label}
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            setValue(saved)
            setRowError(null)
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label={saveLabel}
          disabled={!canSave}
          onClick={() => void commit()}
        >
          {pending ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
        </Button>
        {onRemove ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 shrink-0"
            aria-label={removeLabel}
            disabled={pending}
            onClick={onRemove}
          >
            <Trash2Icon />
          </Button>
        ) : null}
      </div>
      {rowError ? <FieldError errors={[{ message: rowError }]} /> : null}
    </div>
  )
}

function DraftNameField({
  pending,
  label,
  saveLabel,
  placeholder,
  onSave,
  onCancel,
}: {
  pending: boolean
  label: string
  saveLabel: string
  placeholder: string
  onSave: (name: string) => Promise<unknown>
  onCancel: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [rowError, setRowError] = useState<string | null>(null)
  const trimmed = value.trim()
  const canSave = trimmed.length > 0 && !pending

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function commit() {
    if (!canSave) return
    try {
      await onSave(trimmed)
      onCancel()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'name_taken') {
        setRowError(failureMessage(error, 'This name is already used.'))
        return
      }
      toast.add({ type: 'error', title: failureMessage(error, 'Could not save') })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          value={value}
          disabled={pending}
          aria-invalid={rowError ? true : undefined}
          aria-label={label}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            onCancel()
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label={saveLabel}
          disabled={!canSave}
          onClick={() => void commit()}
        >
          {pending ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
        </Button>
      </div>
      {rowError ? <FieldError errors={[{ message: rowError }]} /> : null}
    </div>
  )
}

function VarietyRow({
  commodityId,
  variety,
  onRemove,
}: {
  commodityId: string
  variety: CommodityVariety
  onRemove: () => void
}) {
  const update = useUpdateCommodityVariety(useFacilityOrgId())

  return (
    <NameField
      saved={variety.name}
      pending={update.isPending}
      label={`Variety ${variety.name}`}
      saveLabel={`Save ${variety.name}`}
      removeLabel={`Remove ${variety.name}`}
      onSave={async (name) => {
        await update.mutateAsync({ commodityId, varietyId: variety.id, input: { name } })
        toast.add({ type: 'success', title: 'Variety updated' })
      }}
      onRemove={onRemove}
    />
  )
}

function SizeRow({
  commodityId,
  size,
  onRemove,
}: {
  commodityId: string
  size: CommoditySize
  onRemove: () => void
}) {
  const update = useUpdateCommoditySize(useFacilityOrgId())

  return (
    <NameField
      saved={size.name}
      pending={update.isPending}
      label={`Bag size ${size.name}`}
      saveLabel={`Save ${size.name}`}
      removeLabel={`Remove ${size.name}`}
      onSave={async (name) => {
        await update.mutateAsync({ commodityId, sizeId: size.id, input: { name } })
        toast.add({ type: 'success', title: 'Bag size updated' })
      }}
      onRemove={onRemove}
    />
  )
}

function VarietyDraft({ commodityId, onDone }: { commodityId: string; onDone: () => void }) {
  const create = useCreateCommodityVariety(useFacilityOrgId())

  return (
    <DraftNameField
      pending={create.isPending}
      label="New variety"
      saveLabel="Save variety"
      placeholder="Variety name"
      onSave={async (name) => {
        await create.mutateAsync({ commodityId, input: { name } })
        toast.add({ type: 'success', title: 'Variety added' })
      }}
      onCancel={onDone}
    />
  )
}

function SizeDraft({ commodityId, onDone }: { commodityId: string; onDone: () => void }) {
  const create = useCreateCommoditySize(useFacilityOrgId())

  return (
    <DraftNameField
      pending={create.isPending}
      label="New bag size"
      saveLabel="Save bag size"
      placeholder="Size name"
      onSave={async (name) => {
        await create.mutateAsync({ commodityId, input: { name } })
        toast.add({ type: 'success', title: 'Bag size added' })
      }}
      onCancel={onDone}
    />
  )
}

function ChildColumn({
  title,
  description,
  addLabel,
  drafting,
  onAdd,
  children,
}: {
  title: string
  description: string
  addLabel: string
  drafting: boolean
  onAdd: () => void
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {children}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={drafting}
        onClick={onAdd}
      >
        <PlusIcon />
        {addLabel}
      </Button>
    </div>
  )
}

function CommodityCard({
  commodity,
  index,
  onRemove,
  onRemoveVariety,
  onRemoveSize,
}: {
  commodity: Commodity
  index: number
  onRemove: () => void
  onRemoveVariety: (variety: CommodityVariety) => void
  onRemoveSize: (size: CommoditySize) => void
}) {
  const update = useUpdateCommodity(useFacilityOrgId())
  const [varietyDraft, setVarietyDraft] = useState(false)
  const [sizeDraft, setSizeDraft] = useState(false)
  const label = commodity.name.trim() || `commodity ${index + 1}`

  return (
    <div className="border-border flex flex-col gap-4 rounded-xl border p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold">Commodity {index + 1}</p>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label={`Remove ${label}`}
          disabled={update.isPending}
          onClick={onRemove}
        >
          <Trash2Icon />
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Name</p>
        <NameField
          saved={commodity.name}
          pending={update.isPending}
          label={`Commodity ${index + 1} name`}
          saveLabel={`Save ${label}`}
          onSave={async (name) => {
            await update.mutateAsync({ commodityId: commodity.id, input: { name } })
            toast.add({ type: 'success', title: 'Commodity updated' })
          }}
        />
      </div>
      <Separator />
      <div className="grid gap-6 sm:grid-cols-2">
        <ChildColumn
          title="Varieties"
          description="Add, edit, or remove each variety individually."
          addLabel="Add variety"
          drafting={varietyDraft}
          onAdd={() => setVarietyDraft(true)}
        >
          {commodity.varieties.length > 0 || varietyDraft ? (
            <div className="flex flex-col gap-2">
              {commodity.varieties.map((variety) => (
                <VarietyRow
                  key={variety.id}
                  commodityId={commodity.id}
                  variety={variety}
                  onRemove={() => onRemoveVariety(variety)}
                />
              ))}
              {varietyDraft ? (
                <VarietyDraft commodityId={commodity.id} onDone={() => setVarietyDraft(false)} />
              ) : null}
            </div>
          ) : null}
        </ChildColumn>
        <ChildColumn
          title="Sizes"
          description="Add, edit, or remove each bag size individually."
          addLabel="Add size"
          drafting={sizeDraft}
          onAdd={() => setSizeDraft(true)}
        >
          {commodity.sizes.length > 0 || sizeDraft ? (
            <div className="flex flex-col gap-2">
              {commodity.sizes.map((size) => (
                <SizeRow
                  key={size.id}
                  commodityId={commodity.id}
                  size={size}
                  onRemove={() => onRemoveSize(size)}
                />
              ))}
              {sizeDraft ? (
                <SizeDraft commodityId={commodity.id} onDone={() => setSizeDraft(false)} />
              ) : null}
            </div>
          ) : null}
        </ChildColumn>
      </div>
    </div>
  )
}

function CommodityDraft({ onDone }: { onDone: () => void }) {
  const create = useCreateCommodity(useFacilityOrgId())

  return (
    <div className="border-border flex flex-col gap-3 rounded-xl border border-dashed p-4 sm:p-5">
      <p className="text-sm font-semibold">New commodity</p>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Name</p>
        <DraftNameField
          pending={create.isPending}
          label="New commodity name"
          saveLabel="Save commodity"
          placeholder="Commodity name"
          onSave={async (name) => {
            await create.mutateAsync({ name })
            toast.add({ type: 'success', title: 'Commodity added' })
          }}
          onCancel={onDone}
        />
      </div>
    </div>
  )
}

function removalCopy(target: Removal | null) {
  if (target?.kind === 'commodity') {
    return 'This commodity and its varieties and sizes are removed.'
  }
  if (target?.kind === 'variety') return 'This variety is removed from the commodity.'
  return 'This bag size is removed from the commodity.'
}

function RemoveCommodityDialog({
  target,
  open,
  onOpenChange,
}: {
  target: Removal | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [serverError, setServerError] = useState<unknown>(null)
  const deleteCommodityMutation = useDeleteCommodity(useFacilityOrgId())
  const deleteVariety = useDeleteCommodityVariety(useFacilityOrgId())
  const deleteSize = useDeleteCommoditySize(useFacilityOrgId())
  const isPending =
    deleteCommodityMutation.isPending || deleteVariety.isPending || deleteSize.isPending

  async function confirm() {
    if (!target) return
    setServerError(null)
    try {
      if (target.kind === 'commodity') {
        await deleteCommodityMutation.mutateAsync(target.id)
        toast.add({ type: 'success', title: 'Commodity removed' })
      } else if (target.kind === 'variety') {
        await deleteVariety.mutateAsync({ commodityId: target.commodityId, varietyId: target.id })
        toast.add({ type: 'success', title: 'Variety removed' })
      } else {
        await deleteSize.mutateAsync({ commodityId: target.commodityId, sizeId: target.id })
        toast.add({ type: 'success', title: 'Bag size removed' })
      }
      onOpenChange(false)
    } catch (error) {
      setServerError(error)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isPending) return
        if (!next) setServerError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {target?.label ?? 'this'}?</DialogTitle>
          <DialogDescription>{removalCopy(target)}</DialogDescription>
        </DialogHeader>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>{errorTitle(serverError, 'Could not delete')}</AlertTitle>
            <AlertDescription>
              {errorDescription(serverError, 'Could not delete this.')}
            </AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isPending || !target}
            onClick={() => void confirm()}
          >
            {isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
            {isPending ? 'Removing…' : 'Remove'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CommoditiesEmpty() {
  return (
    <div className="border-border flex flex-col items-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center">
      <div className="bg-muted text-foreground mb-1 flex size-10 items-center justify-center rounded-xl">
        <SproutIcon className="size-5" aria-hidden />
      </div>
      <p className="text-sm font-medium">No commodities</p>
      <p className="text-muted-foreground max-w-sm text-sm">
        Add a commodity, then its varieties and bag sizes.
      </p>
    </div>
  )
}

export function CommoditiesSection({ organizationId }: { organizationId: string }) {
  const { data: commodities = [] } = useCommodities(organizationId)
  const [drafting, setDrafting] = useState(false)
  const [removing, setRemoving] = useState<Removal | null>(null)

  return (
    <FacilityOrgIdContext.Provider value={organizationId}>
    <>
      <div className="flex flex-col gap-4">
        {commodities.length === 0 && !drafting ? <CommoditiesEmpty /> : null}
        {commodities.map((commodity, index) => (
          <CommodityCard
            key={commodity.id}
            commodity={commodity}
            index={index}
            onRemove={() =>
              setRemoving({
                kind: 'commodity',
                id: commodity.id,
                label: commodity.name.trim() || `commodity ${index + 1}`,
              })
            }
            onRemoveVariety={(variety) =>
              setRemoving({
                kind: 'variety',
                commodityId: commodity.id,
                id: variety.id,
                label: variety.name,
              })
            }
            onRemoveSize={(size) =>
              setRemoving({
                kind: 'size',
                commodityId: commodity.id,
                id: size.id,
                label: size.name,
              })
            }
          />
        ))}
        {drafting ? <CommodityDraft onDone={() => setDrafting(false)} /> : null}
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={drafting}
          onClick={() => setDrafting(true)}
        >
          <PlusIcon />
          Add commodity
        </Button>
      </div>
      <RemoveCommodityDialog
        target={removing}
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      />
    </>
    </FacilityOrgIdContext.Provider>
  )
}
