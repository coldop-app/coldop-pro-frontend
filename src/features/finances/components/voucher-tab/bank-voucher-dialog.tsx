import { Plus } from 'lucide-react'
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { parseVoucherAmount } from '@/features/finances/shared/voucher-amount'
import { toDateKey } from '@/features/finances/shared/date-keys'
import type { CreateBankVoucherInput } from '@/features/finances/types'

type ComboboxUiState = { search: string; open: boolean }

type BankRowState = {
  key: string
  date: Date | undefined
  ledgerId: string
  receipt: string
  payment: string
}

const emptyCombobox = (): ComboboxUiState => ({ search: '', open: false })

function emptyRow(): BankRowState {
  return {
    key: crypto.randomUUID(),
    date: new Date(),
    ledgerId: '',
    receipt: '',
    payment: '',
  }
}

function isBlankRow(row: BankRowState) {
  return !row.ledgerId && !row.receipt.trim() && !row.payment.trim()
}

type BankVoucherDialogProps = {
  onOpenChange: (open: boolean) => void
  bankLedgerOptions: ComboboxOption[]
  ledgerOptions: ComboboxOption[]
  isPending: boolean
  onSubmit: (values: CreateBankVoucherInput) => void
}

export function BankVoucherDialog({
  onOpenChange,
  bankLedgerOptions,
  ledgerOptions,
  isPending,
  onSubmit,
}: BankVoucherDialogProps) {
  const [bankLedgerId, setBankLedgerId] = useState('')
  const [bankCombobox, setBankCombobox] = useState(emptyCombobox)
  const [rows, setRows] = useState<BankRowState[]>(() => [
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
  ])

  const bankSorted = useMemo(
    () => filterAndSortOptions(bankCombobox.search, bankLedgerOptions),
    [bankCombobox.search, bankLedgerOptions],
  )

  const filledRows = rows.filter((row) => !isBlankRow(row))
  const parsedRows = filledRows.map((row) => {
    const receipt = parseVoucherAmount(row.receipt)
    const payment = parseVoucherAmount(row.payment)
    const both = Boolean(row.receipt.trim()) && Boolean(row.payment.trim())
    return { row, receipt, payment, both }
  })
  const rowsValid =
    parsedRows.length > 0 &&
    parsedRows.every(
      ({ row, receipt, payment, both }) =>
        Boolean(row.date) &&
        Boolean(row.ledgerId) &&
        row.ledgerId !== bankLedgerId &&
        !both &&
        ((receipt !== null && payment === null && !row.payment.trim()) ||
          (payment !== null && receipt === null && !row.receipt.trim())),
    )
  const canSubmit = Boolean(bankLedgerId) && rowsValid && !isPending

  function updateRow(key: string, patch: Partial<BankRowState>) {
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)))
  }

  function handleSubmit() {
    if (!canSubmit) return
    onSubmit({
      bankLedgerId,
      rows: parsedRows.map(({ row, receipt, payment }) => ({
        voucherDate: toDateKey(row.date ?? new Date()),
        ledgerId: row.ledgerId,
        ...(receipt !== null ? { receipt } : {}),
        ...(payment !== null ? { payment } : {}),
      })),
    })
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Bank voucher</DialogTitle>
          <DialogDescription>
            Record receipts and payments against one bank. Each row is saved as its own entry.
          </DialogDescription>
        </DialogHeader>

        <form
          id="bank-voucher-form"
          onSubmit={(event) => {
            event.preventDefault()
            handleSubmit()
          }}
          className="flex flex-col gap-4"
        >
          <Field>
            <FieldLabel htmlFor="bank-voucher-bank">Select bank</FieldLabel>
            <SearchableOptionCombobox
              id="bank-voucher-bank"
              name="bankLedger"
              value={bankLedgerId}
              onValueChange={setBankLedgerId}
              onBlur={() => {}}
              isInvalid={false}
              placeholder="Select bank"
              emptyMessage="No bank ledgers found."
              options={bankLedgerOptions}
              sortedOptions={bankSorted}
              search={bankCombobox.search}
              setSearch={(search) => setBankCombobox((current) => ({ ...current, search }))}
              open={bankCombobox.open}
              setOpen={(next) => setBankCombobox((current) => ({ ...current, open: next }))}
              disabled={isPending}
            />
          </Field>

          <div className="flex flex-col gap-3">
            <div className="text-muted-foreground hidden grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] gap-2 text-xs font-medium sm:grid">
              <span>Date</span>
              <span>Ledger</span>
              <span>Receipt</span>
              <span>Payment</span>
            </div>
            {rows.map((row, index) => (
              <BankVoucherRow
                key={row.key}
                index={index}
                row={row}
                ledgerOptions={ledgerOptions.filter((option) => option.id !== bankLedgerId)}
                disabled={isPending}
                onChange={(patch) => updateRow(row.key, patch)}
              />
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            className="self-end"
            disabled={isPending}
            onClick={() => setRows((current) => [...current, emptyRow()])}
          >
            <Plus />
            Add another row
          </Button>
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
          <Button type="submit" form="bank-voucher-form" disabled={!canSubmit}>
            {isPending ? 'Saving…' : 'Save bank voucher'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function BankVoucherRow({
  index,
  row,
  ledgerOptions,
  disabled,
  onChange,
}: {
  index: number
  row: BankRowState
  ledgerOptions: ComboboxOption[]
  disabled: boolean
  onChange: (patch: Partial<BankRowState>) => void
}) {
  const [ledgerCombobox, setLedgerCombobox] = useState(emptyCombobox)
  const sorted = useMemo(
    () => filterAndSortOptions(ledgerCombobox.search, ledgerOptions),
    [ledgerCombobox.search, ledgerOptions],
  )

  return (
    <div className="grid gap-2 rounded-2xl border p-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] sm:rounded-none sm:border-0 sm:p-0">
      <Field>
        <FieldLabel htmlFor={`bank-row-date-${row.key}`} className="sm:sr-only">
          Date
        </FieldLabel>
        <DatePickerInput
          id={`bank-row-date-${row.key}`}
          value={row.date}
          onChange={(date) => onChange({ date })}
          placeholder="Select date"
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`bank-row-ledger-${row.key}`} className="sm:sr-only">
          Ledger
        </FieldLabel>
        <SearchableOptionCombobox
          id={`bank-row-ledger-${row.key}`}
          name={`bankLedgerRow-${index}`}
          value={row.ledgerId}
          onValueChange={(ledgerId) => onChange({ ledgerId })}
          onBlur={() => {}}
          isInvalid={false}
          placeholder="Select ledger"
          emptyMessage="No ledgers found."
          options={ledgerOptions}
          sortedOptions={sorted}
          search={ledgerCombobox.search}
          setSearch={(search) => setLedgerCombobox((current) => ({ ...current, search }))}
          open={ledgerCombobox.open}
          setOpen={(open) => setLedgerCombobox((current) => ({ ...current, open }))}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`bank-row-receipt-${row.key}`} className="sm:sr-only">
          Receipt
        </FieldLabel>
        <Input
          id={`bank-row-receipt-${row.key}`}
          type="number"
          step="0.01"
          min={0.01}
          inputMode="decimal"
          value={row.receipt}
          onChange={(event) => onChange({ receipt: event.target.value, payment: '' })}
          onWheel={(event) => event.currentTarget.blur()}
          disabled={disabled}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`bank-row-payment-${row.key}`} className="sm:sr-only">
          Payment
        </FieldLabel>
        <Input
          id={`bank-row-payment-${row.key}`}
          type="number"
          step="0.01"
          min={0.01}
          inputMode="decimal"
          value={row.payment}
          onChange={(event) => onChange({ payment: event.target.value, receipt: '' })}
          onWheel={(event) => event.currentTarget.blur()}
          disabled={disabled}
        />
      </Field>
    </div>
  )
}
