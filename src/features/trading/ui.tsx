import { useMemo, useState, type ReactNode } from 'react'
import {
  filterAndSortOptions,
  SearchableOptionCombobox,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { useIsMobile } from '@/hooks/use-mobile'
import { ApiError } from '@/lib/api/client'

export function tradingErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError && error.message ? error.message : fallback
}

export { TradingEmpty } from '@/features/trading/list-chrome.tsx'

export function TradingSelectField({
  id,
  label,
  value,
  onValueChange,
  placeholder,
  options,
  disabled,
}: {
  id: string
  label: string
  value: string
  onValueChange: (value: string) => void
  placeholder: string
  options: Array<{ value: string; label: string }>
  disabled?: boolean
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value || null}
        onValueChange={(next) => onValueChange(next == null ? '' : String(next))}
        items={options}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="border-border bg-background w-full border">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export function TradingComboboxField({
  id,
  label,
  value,
  onValueChange,
  placeholder,
  emptyMessage,
  options,
  disabled,
}: {
  id: string
  label: string
  value: string
  onValueChange: (value: string) => void
  placeholder: string
  emptyMessage: string
  options: ComboboxOption[]
  disabled?: boolean
}) {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const sortedOptions = useMemo(
    () => filterAndSortOptions(search, options),
    [options, search],
  )
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <SearchableOptionCombobox
        id={id}
        name={id}
        value={value}
        onValueChange={onValueChange}
        onBlur={() => undefined}
        isInvalid={false}
        placeholder={placeholder}
        emptyMessage={emptyMessage}
        options={options}
        sortedOptions={sortedOptions}
        search={search}
        setSearch={setSearch}
        open={open}
        setOpen={setOpen}
        disabled={disabled}
      />
    </Field>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pending,
  destructive,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  pending?: boolean
  destructive?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function TextPromptDialog({
  open,
  title,
  description,
  label,
  value,
  onValueChange,
  confirmLabel,
  pending,
  multiline,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  title: string
  description?: string
  label: string
  value: string
  onValueChange: (value: string) => void
  confirmLabel: string
  pending?: boolean
  multiline?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor={`${title}-value`}>{label}</FieldLabel>
          {multiline ? (
            <Textarea
              id={`${title}-value`}
              value={value}
              onChange={(event) => onValueChange(event.target.value)}
            />
          ) : (
            <Input
              id={`${title}-value`}
              value={value}
              onChange={(event) => onValueChange(event.target.value)}
            />
          )}
        </Field>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function TradingFormDialog({
  open,
  onOpenChange,
  title,
  description,
  formId,
  submitLabel,
  pending,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  formId: string
  submitLabel: string
  pending?: boolean
  children: ReactNode
}) {
  const isMobile = useIsMobile()
  const content = open ? (
    <>
      <DialogHeader className="border-border shrink-0 border-b px-5 py-4 pr-14 sm:px-6 sm:py-5">
        <DialogTitle className="text-xl leading-none">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        {children}
      </div>
      <DialogFooter className="border-border bg-popover shrink-0 gap-2 border-t px-5 py-4 sm:px-6">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button type="submit" form={formId} disabled={pending}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </>
  ) : null

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[92dvh] gap-0 overflow-hidden rounded-t-3xl p-0"
        >
          <div
            aria-hidden
            className="bg-muted-foreground/30 mx-auto mt-2 h-1 w-10 shrink-0 rounded-full"
          />
          {content}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      {open ? (
        <DialogContent className="flex max-h-[min(90dvh,820px)] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          {content}
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
