import { Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { DatePickerInput } from '@/components/date-picker'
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toDateKey } from '@/features/finances/shared/date-keys'
import { formatInr } from '@/features/finances/shared/format-currency'
import { parseVoucherAmount } from '@/features/finances/shared/voucher-amount'
import type { DebitCreditSide } from '@/features/finances/types'

type ComboboxUiState = { search: string; open: boolean }

type JournalLineState = {
  key: string
  ledgerId: string
  amount: string
}

export type JournalVoucherInitialValues = {
  date?: Date
  narration?: string
  debitLines?: { ledgerId: string; amount: string }[]
  creditLines?: { ledgerId: string; amount: string }[]
}

export type JournalVoucherSubmitValues = {
  date: string
  narration: string
  lines: { ledgerId: string; side: DebitCreditSide; amount: number }[]
}

type JournalVoucherDialogProps = {
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  submitLabel: string
  ledgerOptions: ComboboxOption[]
  initialValues?: JournalVoucherInitialValues
  isPending: boolean
  onSubmit: (values: JournalVoucherSubmitValues) => void
}

const emptyCombobox = (): ComboboxUiState => ({ search: '', open: false })

function emptyLine(initial?: { ledgerId: string; amount: string }): JournalLineState {
  return {
    key: crypto.randomUUID(),
    ledgerId: initial?.ledgerId ?? '',
    amount: initial?.amount ?? '',
  }
}

function initialLines(values?: { ledgerId: string; amount: string }[]) {
  if (values && values.length > 0) return values.map((value) => emptyLine(value))
  return [emptyLine()]
}

function parsedLines(lines: JournalLineState[]) {
  return lines.map((line) => ({
    ...line,
    amountNumber: parseVoucherAmount(line.amount),
  }))
}

function sideTotal(lines: ReturnType<typeof parsedLines>) {
  return lines.reduce((sum, line) => sum + (line.amountNumber ?? 0), 0)
}

export function JournalVoucherDialog({
  onOpenChange,
  title,
  description,
  submitLabel,
  ledgerOptions,
  initialValues,
  isPending,
  onSubmit,
}: JournalVoucherDialogProps) {
  const [date, setDate] = useState<Date | undefined>(() => initialValues?.date ?? new Date())
  const [narration, setNarration] = useState(initialValues?.narration ?? '')
  const [debitLines, setDebitLines] = useState(() => initialLines(initialValues?.debitLines))
  const [creditLines, setCreditLines] = useState(() => initialLines(initialValues?.creditLines))

  const parsedDebits = parsedLines(debitLines)
  const parsedCredits = parsedLines(creditLines)
  const debitTotal = sideTotal(parsedDebits)
  const creditTotal = sideTotal(parsedCredits)
  const debitIds = parsedDebits.map((line) => line.ledgerId).filter(Boolean)
  const creditIds = parsedCredits.map((line) => line.ledgerId).filter(Boolean)
  const overlap = debitIds.some((id) => creditIds.includes(id))
  const linesComplete =
    parsedDebits.every((line) => line.ledgerId && line.amountNumber !== null) &&
    parsedCredits.every((line) => line.ledgerId && line.amountNumber !== null)
  const totalsMatch =
    debitTotal > 0 && Number(debitTotal.toFixed(2)) === Number(creditTotal.toFixed(2))
  const canSubmit = Boolean(date) && linesComplete && totalsMatch && !overlap && !isPending

  function handleSubmit() {
    if (!canSubmit || !date) return
    onSubmit({
      date: toDateKey(date),
      narration: narration.trim(),
      lines: [
        ...parsedDebits.map((line) => ({
          ledgerId: line.ledgerId,
          side: 'debit' as const,
          amount: line.amountNumber ?? 0,
        })),
        ...parsedCredits.map((line) => ({
          ledgerId: line.ledgerId,
          side: 'credit' as const,
          amount: line.amountNumber ?? 0,
        })),
      ],
    })
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form
          id="journal-voucher-form"
          onSubmit={(event) => {
            event.preventDefault()
            handleSubmit()
          }}
        >
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="journal-voucher-date">Date</FieldLabel>
              <DatePickerInput
                id="journal-voucher-date"
                value={date}
                onChange={setDate}
                placeholder="Select date"
                disabled={isPending}
              />
            </Field>

            <JournalSideSection
              title="Debit ledgers"
              lines={debitLines}
              ledgerOptions={ledgerOptions}
              disabled={isPending}
              onChange={setDebitLines}
            />
            <JournalSideSection
              title="Credit ledgers"
              lines={creditLines}
              ledgerOptions={ledgerOptions}
              disabled={isPending}
              onChange={setCreditLines}
            />

            <div className="bg-muted/40 flex flex-col gap-1 rounded-2xl px-3 py-2 text-sm">
              <div className="flex items-center justify-between">
                <span>Debit total</span>
                <span className="font-medium tabular-nums">{formatInr(debitTotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Credit total</span>
                <span className="font-medium tabular-nums">{formatInr(creditTotal)}</span>
              </div>
              {!totalsMatch && linesComplete ? (
                <FieldDescription className="text-destructive">
                  Debit and credit totals must be equal.
                </FieldDescription>
              ) : null}
              {overlap ? (
                <FieldDescription className="text-destructive">
                  A ledger cannot be both debited and credited on the same voucher.
                </FieldDescription>
              ) : null}
            </div>

            <Field>
              <FieldLabel htmlFor="journal-voucher-narration">Narration</FieldLabel>
              <Textarea
                id="journal-voucher-narration"
                value={narration}
                onChange={(event) => setNarration(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Optional narration"
                disabled={isPending}
              />
            </Field>
          </FieldGroup>
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" form="journal-voucher-form" disabled={!canSubmit}>
            {isPending ? 'Saving…' : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function JournalSideSection({
  title,
  lines,
  ledgerOptions,
  disabled,
  onChange,
}: {
  title: string
  lines: JournalLineState[]
  ledgerOptions: ComboboxOption[]
  disabled: boolean
  onChange: (lines: JournalLineState[]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{title}</p>
      {lines.map((line, index) => (
        <JournalLineRow
          key={line.key}
          title={title}
          index={index}
          line={line}
          canRemove={lines.length > 1}
          ledgerOptions={ledgerOptions}
          disabled={disabled}
          onChange={(patch) =>
            onChange(lines.map((current) => (current.key === line.key ? { ...current, ...patch } : current)))
          }
          onRemove={() => onChange(lines.filter((current) => current.key !== line.key))}
        />
      ))}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={disabled}
        onClick={() => onChange([...lines, emptyLine()])}
      >
        <Plus />
        Add more
      </Button>
    </div>
  )
}

function JournalLineRow({
  title,
  index,
  line,
  canRemove,
  ledgerOptions,
  disabled,
  onChange,
  onRemove,
}: {
  title: string
  index: number
  line: JournalLineState
  canRemove: boolean
  ledgerOptions: ComboboxOption[]
  disabled: boolean
  onChange: (patch: Partial<JournalLineState>) => void
  onRemove: () => void
}) {
  const [combobox, setCombobox] = useState(emptyCombobox)
  const sorted = useMemo(
    () => filterAndSortOptions(combobox.search, ledgerOptions),
    [combobox.search, ledgerOptions],
  )

  return (
    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:items-end">
      <Field>
        <FieldLabel htmlFor={`${title}-ledger-${line.key}`} className="sm:sr-only">
          Ledger
        </FieldLabel>
        <SearchableOptionCombobox
          id={`${title}-ledger-${line.key}`}
          name={`${title}-ledger-${index}`}
          value={line.ledgerId}
          onValueChange={(ledgerId) => onChange({ ledgerId })}
          onBlur={() => {}}
          isInvalid={false}
          placeholder="Select ledger"
          emptyMessage="No ledgers found."
          options={ledgerOptions}
          sortedOptions={sorted}
          search={combobox.search}
          setSearch={(search) => setCombobox((current) => ({ ...current, search }))}
          open={combobox.open}
          setOpen={(open) => setCombobox((current) => ({ ...current, open }))}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${title}-amount-${line.key}`} className="sm:sr-only">
          Amount
        </FieldLabel>
        <Input
          id={`${title}-amount-${line.key}`}
          type="number"
          step="0.01"
          min={0.01}
          inputMode="decimal"
          value={line.amount}
          onChange={(event) => onChange({ amount: event.target.value })}
          onWheel={(event) => event.currentTarget.blur()}
          disabled={disabled}
        />
      </Field>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled || !canRemove}
        aria-label={`Remove ${title.toLowerCase()} row`}
        onClick={onRemove}
      >
        <Trash2 />
      </Button>
    </div>
  )
}
