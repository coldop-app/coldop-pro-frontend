import { LoaderCircleIcon, PlusIcon, SaveIcon, Trash2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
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
import { toast } from '@/components/ui/toast'
import {
  useCreateStockFilterOption,
  useDeleteStockFilterOption,
  useUpdateStockFilterOption,
} from '@/features/settings/hooks/use-stock-filter-options'
import type { StockFilterOption } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const errorTitles: Record<string, string> = {
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Filter option not found',
  no_active_facility: 'Choose a cold storage',
}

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

function OptionRow({
  organizationId,
  option,
  onRemove,
}: {
  organizationId: string
  option: StockFilterOption
  onRemove: () => void
}) {
  const update = useUpdateStockFilterOption(organizationId)
  const [value, setValue] = useState(option.label)
  const [savedLabel, setSavedLabel] = useState(option.label)
  const [rowError, setRowError] = useState<string | null>(null)
  const trimmed = value.trim()
  const canSave = trimmed.length > 0 && trimmed !== option.label && !update.isPending

  if (option.label !== savedLabel) {
    setSavedLabel(option.label)
    if (trimmed === savedLabel || trimmed === option.label) {
      setValue(option.label)
      setRowError(null)
    }
  }

  async function commit() {
    if (!canSave) return
    try {
      await update.mutateAsync({ optionId: option.id, input: { label: trimmed } })
      toast.add({ type: 'success', title: 'Filter option updated' })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'label_taken') {
        setRowError(failureMessage(error, 'This label is already used.'))
        return
      }
      toast.add({
        type: 'error',
        title: failureMessage(error, 'Could not update filter option'),
      })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Input
          value={value}
          disabled={update.isPending}
          aria-invalid={rowError ? true : undefined}
          aria-label={`Filter option ${option.label}`}
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            setValue(option.label)
            setRowError(null)
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label={`Save ${option.label}`}
          disabled={!canSave}
          onClick={() => void commit()}
        >
          {update.isPending ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label={`Remove ${option.label}`}
          disabled={update.isPending}
          onClick={onRemove}
        >
          <Trash2Icon />
        </Button>
      </div>
      {rowError ? <FieldError errors={[{ message: rowError }]} /> : null}
    </div>
  )
}

function DraftOptionRow({
  organizationId,
  onDone,
}: {
  organizationId: string
  onDone: () => void
}) {
  const create = useCreateStockFilterOption(organizationId)
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [rowError, setRowError] = useState<string | null>(null)
  const trimmed = value.trim()
  const canSave = trimmed.length > 0 && !create.isPending

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function commit() {
    if (!canSave) return
    try {
      await create.mutateAsync({ label: trimmed })
      toast.add({ type: 'success', title: 'Filter option added' })
      onDone()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'label_taken') {
        setRowError(failureMessage(error, 'This label is already used.'))
        return
      }
      toast.add({
        type: 'error',
        title: failureMessage(error, 'Could not add filter option'),
      })
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          value={value}
          disabled={create.isPending}
          aria-invalid={rowError ? true : undefined}
          aria-label="New filter option"
          placeholder="Filter name"
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            onDone()
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label="Save filter option"
          disabled={!canSave}
          onClick={() => void commit()}
        >
          {create.isPending ? <LoaderCircleIcon className="animate-spin" /> : <SaveIcon />}
        </Button>
      </div>
      {rowError ? <FieldError errors={[{ message: rowError }]} /> : null}
    </div>
  )
}

function RemoveOptionDialog({
  organizationId,
  option,
  open,
  onOpenChange,
}: {
  organizationId: string
  option: StockFilterOption | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [serverError, setServerError] = useState<unknown>(null)
  const remove = useDeleteStockFilterOption(organizationId)

  async function confirm() {
    if (!option) return
    setServerError(null)
    try {
      await remove.mutateAsync(option.id)
      toast.add({ type: 'success', title: 'Filter option removed' })
      onOpenChange(false)
    } catch (error) {
      setServerError(error)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (remove.isPending) return
        if (!next) setServerError(null)
        onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {option?.label ?? 'this filter'}?</DialogTitle>
          <DialogDescription>
            This filter option is removed from inventory views.
          </DialogDescription>
        </DialogHeader>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>{errorTitle(serverError, 'Could not delete')}</AlertTitle>
            <AlertDescription>
              {errorDescription(serverError, 'Could not delete this filter option.')}
            </AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={remove.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending || !option}
            onClick={() => void confirm()}
          >
            {remove.isPending ? <LoaderCircleIcon className="animate-spin" /> : null}
            {remove.isPending ? 'Removing…' : 'Remove'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function StockFilterOptions({ organizationId, options }: { organizationId: string; options: StockFilterOption[] }) {
  const [drafting, setDrafting] = useState(false)
  const [removing, setRemoving] = useState<StockFilterOption | null>(null)

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Stock filter options</p>
          <p className="text-muted-foreground text-sm">
            Define the filter values available in inventory views.
          </p>
        </div>
        {options.length > 0 || drafting ? (
          <div className="flex flex-col gap-2">
            {options.map((option) => (
              <OptionRow
                key={option.id}
                organizationId={organizationId}
                option={option}
                onRemove={() => setRemoving(option)}
              />
            ))}
            {drafting ? (
              <DraftOptionRow
                organizationId={organizationId}
                onDone={() => setDrafting(false)}
              />
            ) : null}
          </div>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={drafting}
          onClick={() => setDrafting(true)}
        >
          <PlusIcon />
          Add filter option
        </Button>
      </div>
      <RemoveOptionDialog
        organizationId={organizationId}
        option={removing}
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
      />
    </>
  )
}
