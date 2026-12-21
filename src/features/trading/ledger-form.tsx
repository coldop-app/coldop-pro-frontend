import { useState } from 'react'

import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import {
  createTradingLedger,
  updateTradingLedger,
  type TradingLedger,
} from '@/features/trading/api.ts'
import {
  TradingFormDialog,
  TradingSelectField,
  tradingErrorMessage,
} from '@/features/trading/ui.tsx'

const LEDGER_FORM_ID = 'trading-ledger-form'

export function LedgerFormDialog({
  open,
  ledger,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  ledger: TradingLedger | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [name, setName] = useState(ledger?.name ?? '')
  const [phone, setPhone] = useState(ledger?.phone ?? '')
  const [address, setAddress] = useState(ledger?.address ?? '')
  const [opening, setOpening] = useState(ledger ? String(ledger.openingBalance) : '0')
  const [openingSide, setOpeningSide] = useState<'debit' | 'credit'>(
    ledger?.openingBalanceSide ?? 'debit',
  )
  const [pending, setPending] = useState(false)

  return (
    <TradingFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={ledger ? 'Edit ledger' : 'Add ledger'}
      description="Opening balance follows the same debit and credit sides as company books."
      formId={LEDGER_FORM_ID}
      submitLabel={ledger ? 'Save ledger' : 'Add ledger'}
      pending={pending}
    >
      <form
        id={LEDGER_FORM_ID}
        onSubmit={(event) => {
          event.preventDefault()
          const body = {
            name,
            phone: phone || null,
            address,
            openingBalance: Number(opening),
            openingBalanceSide: openingSide,
          }
          setPending(true)
          const request = ledger
            ? updateTradingLedger(ledger.id, body)
            : createTradingLedger(body)
          void request
            .then(() => {
              onSaved()
              onOpenChange(false)
              toast.add({
                type: 'success',
                title: ledger ? 'Ledger updated' : 'Ledger created',
              })
            })
            .catch((error: unknown) => {
              toast.add({
                type: 'error',
                title: tradingErrorMessage(error, 'Could not save ledger'),
              })
            })
            .finally(() => setPending(false))
        }}
      >
        <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="trading-ledger-name">Name</FieldLabel>
            <Input
              id="trading-ledger-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="trading-ledger-phone">Phone</FieldLabel>
            <Input
              id="trading-ledger-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </Field>
          <Field className="md:col-span-2">
            <FieldLabel htmlFor="trading-ledger-address">Address</FieldLabel>
            <Textarea
              id="trading-ledger-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="trading-ledger-opening">Opening balance</FieldLabel>
            <Input
              id="trading-ledger-opening"
              value={opening}
              onChange={(event) => setOpening(event.target.value)}
            />
          </Field>
          <TradingSelectField
            id="trading-ledger-side"
            label="Opening side"
            value={openingSide}
            onValueChange={(value) =>
              setOpeningSide(value === 'credit' ? 'credit' : 'debit')
            }
            placeholder="Select side"
            options={[
              { value: 'debit', label: 'Debit' },
              { value: 'credit', label: 'Credit' },
            ]}
          />
        </FieldGroup>
      </form>
    </TradingFormDialog>
  )
}
