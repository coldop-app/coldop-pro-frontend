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
  useCreateShedOption,
  useDeleteShedOption,
  useUpdateShedOption,
} from '@/features/settings/hooks/use-shed-options'
import type { ShedOption } from '@/features/settings/types'
import { ApiError } from '@/lib/api/client'

const errorTitles: Record<string, string> = {
  unauthorized: 'Sign in required',
  no_company: 'No company',
  company_suspended: 'Company suspended',
  not_found: 'Shed option not found',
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
  option: ShedOption
  onRemove: () => void
}) {
  const update = useUpdateShedOption(organizationId)
  const [value, setValue] = useState(option.name)
  const [savedName, setSavedName] = useState(option.name)
  const [rowError, setRowError] = useState<string | null>(null)
  const trimmed = value.trim()
  const canSave = trimmed.length > 0 && trimmed !== option.name && !update.isPending

  if (option.name !== savedName) {
    setSavedName(option.name)
    if (trimmed === savedName || trimmed === option.name) {
      setValue(option.name)
      setRowError(null)
    }
  }

  async function commit() {
    if (!canSave) return
    try {
      await update.mutateAsync({ optionId: option.id, input: { name: trimmed } })
      toast.add({ type: 'success', title: 'Shed option updated' })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'name_taken') {
        setRowError(failureMessage(error, 'This name is already used.'))
        return
      }
      toast.add({
        type: 'error',
        title: failureMessage(error, 'Could not update shed option'),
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
          aria-label={`Shed option ${option.name}`}
          autoComplete="off"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            setValue(option.name)
            setRowError(null)
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-9 shrink-0"
          aria-label={`Save ${option.name}`}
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
          aria-label={`Remove ${option.name}`}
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
  const create = useCreateShedOption(organizationId)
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
      await create.mutateAsync({ name: trimmed })
      toast.add({ type: 'success', title: 'Shed option added' })
      onDone()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'name_taken') {
        setRowError(failureMessage(error, 'This name is already used.'))
        return
      }
      toast.add({
        type: 'error',
        title: failureMessage(error, 'Could not add shed option'),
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
          aria-label="New shed option"
          placeholder="Shed name"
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
          aria-label="Save shed option"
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
  option: ShedOption | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [serverError, setServerError] = useState<unknown>(null)
  const remove = useDeleteShedOption(organizationId)

  async function confirm() {
    if (!option) return
    setServerError(null)
    try {
      await remove.mutateAsync(option.id)
      toast.add({ type: 'success', title: 'Shed option removed' })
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
          <DialogTitle>Remove {option?.name ?? 'this shed'}?</DialogTitle>
          <DialogDescription>
            This shed option is removed from preferences.
          </DialogDescription>
        </DialogHeader>
        {serverError ? (
          <Alert variant="destructive">
            <AlertTitle>{errorTitle(serverError, 'Could not delete')}</AlertTitle>
            <AlertDescription>
              {errorDescription(serverError, 'Could not delete this shed option.')}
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

export function ShedOptions({ organizationId, options }: { organizationId: string; options: ShedOption[] }) {
  const [drafting, setDrafting] = useState(false)
  const [removing, setRemoving] = useState<ShedOption | null>(null)

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Shed options</p>
          <p className="text-muted-foreground text-sm">
            Define the shed names available for this cold storage.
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
          Add shed option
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
