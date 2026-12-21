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

export type VoucherFormInitialValues = {
  date?: Date
  debitLedgerId?: string
  creditLedgerId?: string
  amount?: string
  narration?: string
}

export type VoucherFormSubmitValues = {
  /** YYYY-MM-DD in local calendar */
  date: string
  debitLedgerId: string
  creditLedgerId: string
  amount: number
  narration: string
}

type VoucherFormDialogProps = {
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  submitLabel: string
  debitLedgerOptions: ComboboxOption[]
  creditLedgerOptions: ComboboxOption[]
  debitLabel?: string
  creditLabel?: string
  debitPlaceholder?: string
  creditPlaceholder?: string
  initialValues?: VoucherFormInitialValues
  isPending: boolean
  onSubmit: (values: VoucherFormSubmitValues) => void
}

type ComboboxUiState = { search: string; open: boolean }

const emptyCombobox = (): ComboboxUiState => ({ search: '', open: false })

function hasAtMostTwoDecimals(value: number) {
  return Number(value.toFixed(2)) === value
}

/** Mount with a `key` per open so fields start from `initialValues`. Parent closes on success. */
export function VoucherFormDialog({
  onOpenChange,
  title,
  description,
  submitLabel,
  debitLedgerOptions,
  creditLedgerOptions,
  debitLabel = 'Debit ledger',
  creditLabel = 'Credit ledger',
  debitPlaceholder = 'Select debit ledger',
  creditPlaceholder = 'Select credit ledger',
  initialValues,
  isPending,
  onSubmit,
}: VoucherFormDialogProps) {
  const [date, setDate] = useState<Date | undefined>(() => initialValues?.date ?? new Date())
  const [debitLedgerId, setDebitLedgerId] = useState(initialValues?.debitLedgerId ?? '')
  const [creditLedgerId, setCreditLedgerId] = useState(initialValues?.creditLedgerId ?? '')
  const [amount, setAmount] = useState(initialValues?.amount ?? '')
  const [narration, setNarration] = useState(initialValues?.narration ?? '')
  const [debitCombobox, setDebitCombobox] = useState(emptyCombobox)
  const [creditCombobox, setCreditCombobox] = useState(emptyCombobox)

  const debitSorted = useMemo(
    () => filterAndSortOptions(debitCombobox.search, debitLedgerOptions),
    [debitCombobox.search, debitLedgerOptions],
  )
  const creditSorted = useMemo(
    () => filterAndSortOptions(creditCombobox.search, creditLedgerOptions),
    [creditCombobox.search, creditLedgerOptions],
  )

  const amountNumber = Number(amount)
  const amountValid =
    amount.trim() !== '' &&
    Number.isFinite(amountNumber) &&
    amountNumber >= 0.01 &&
    hasAtMostTwoDecimals(amountNumber)
  const sameLedger = Boolean(debitLedgerId) && debitLedgerId === creditLedgerId
  const canSubmit =
    Boolean(date) &&
    Boolean(debitLedgerId) &&
    Boolean(creditLedgerId) &&
    !sameLedger &&
    amountValid &&
    !isPending

  function handleSubmit() {
    if (!canSubmit || !date) return
    onSubmit({
      date: toDateKey(date),
      debitLedgerId,
      creditLedgerId,
      amount: amountNumber,
      narration: narration.trim(),
    })
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form
          id="voucher-form"
          onSubmit={(event) => {
            event.preventDefault()
            handleSubmit()
          }}
        >
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="voucher-date">Date</FieldLabel>
              <DatePickerInput
                id="voucher-date"
                value={date}
                onChange={setDate}
                placeholder="Select date"
                disabled={isPending}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="voucher-debit">{debitLabel}</FieldLabel>
              <SearchableOptionCombobox
                id="voucher-debit"
                name="debitLedger"
                value={debitLedgerId}
                onValueChange={setDebitLedgerId}
                onBlur={() => {}}
                isInvalid={false}
                placeholder={debitPlaceholder}
                emptyMessage="No ledgers found."
                options={debitLedgerOptions}
                sortedOptions={debitSorted}
                search={debitCombobox.search}
                setSearch={(search) => setDebitCombobox((current) => ({ ...current, search }))}
                open={debitCombobox.open}
                setOpen={(next) => setDebitCombobox((current) => ({ ...current, open: next }))}
                disabled={isPending}
              />
            </Field>

            <Field data-invalid={sameLedger || undefined}>
              <FieldLabel htmlFor="voucher-credit">{creditLabel}</FieldLabel>
              <SearchableOptionCombobox
                id="voucher-credit"
                name="creditLedger"
                value={creditLedgerId}
                onValueChange={setCreditLedgerId}
                onBlur={() => {}}
                isInvalid={sameLedger}
                placeholder={creditPlaceholder}
                emptyMessage="No ledgers found."
                options={creditLedgerOptions}
                sortedOptions={creditSorted}
                search={creditCombobox.search}
                setSearch={(search) => setCreditCombobox((current) => ({ ...current, search }))}
                open={creditCombobox.open}
                setOpen={(next) => setCreditCombobox((current) => ({ ...current, open: next }))}
                disabled={isPending}
              />
              {sameLedger ? (
                <FieldDescription className="text-destructive">
                  {debitLabel} and {creditLabel} must be different.
                </FieldDescription>
              ) : null}
            </Field>

            <Field>
              <FieldLabel htmlFor="voucher-amount">Amount</FieldLabel>
              <Input
                id="voucher-amount"
                type="number"
                step="0.01"
                min={0.01}
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                onWheel={(event) => event.currentTarget.blur()}
                disabled={isPending}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="voucher-narration">Narration</FieldLabel>
              <Textarea
                id="voucher-narration"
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
          <Button type="submit" form="voucher-form" disabled={!canSubmit}>
            {isPending ? 'Saving…' : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
