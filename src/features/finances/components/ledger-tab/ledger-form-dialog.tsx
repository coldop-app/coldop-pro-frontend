import { useMemo, useState } from 'react'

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { natureToLedgerType } from '@/features/finances/mappers/map-ledger'
import type { DebitCreditSide, Ledger, LedgerGroup } from '@/features/finances/types'

export type LedgerFormValues = {
  name: string
  groupId: string
  openingBalance: number
  openingBalanceSide: DebitCreditSide
}

type LedgerFormDialogProps = {
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  ledger?: Ledger | null
  groups: LedgerGroup[]
  nameEditable?: boolean
  isPending: boolean
  onSubmit: (values: LedgerFormValues) => void
}

type ComboboxUiState = { search: string; open: boolean }

const emptyCombobox = (): ComboboxUiState => ({ search: '', open: false })

function defaultSideForNature(nature: LedgerGroup['nature']): DebitCreditSide {
  return nature === 'liability' || nature === 'income' ? 'credit' : 'debit'
}

/** Mount with a `key` per open so fields start from `ledger`. Parent closes on success. */
export function LedgerFormDialog({
  onOpenChange,
  mode,
  ledger,
  groups,
  nameEditable = true,
  isPending,
  onSubmit,
}: LedgerFormDialogProps) {
  const [name, setName] = useState(ledger?.name ?? '')
  const [groupId, setGroupId] = useState(ledger?.groupId ?? '')
  const [openingBalance, setOpeningBalance] = useState(
    ledger && ledger.openingBalance !== 0 ? String(ledger.openingBalance) : '',
  )
  const [openingBalanceSide, setOpeningBalanceSide] = useState<DebitCreditSide>(
    ledger?.openingBalanceSide ?? 'debit',
  )
  const [groupCombobox, setGroupCombobox] = useState(emptyCombobox)

  const childGroups = useMemo(() => groups.filter((group) => group.parentId != null), [groups])

  const groupOptions: ComboboxOption[] = useMemo(
    () =>
      childGroups.map((group) => ({
        id: group.id,
        label: `${natureToLedgerType(group.nature)} · ${group.parentName ?? ''} › ${group.name}`,
      })),
    [childGroups],
  )

  const groupSorted = useMemo(
    () => filterAndSortOptions(groupCombobox.search, groupOptions),
    [groupCombobox.search, groupOptions],
  )

  const selectedGroup = childGroups.find((group) => group.id === groupId)

  function handleGroupChange(nextGroupId: string) {
    setGroupId(nextGroupId)
    const group = childGroups.find((item) => item.id === nextGroupId)
    if (group && mode === 'add') setOpeningBalanceSide(defaultSideForNature(group.nature))
  }

  const openingNumber = openingBalance.trim() === '' ? 0 : Number(openingBalance)
  const openingValid =
    Number.isFinite(openingNumber) &&
    openingNumber >= 0 &&
    Number(openingNumber.toFixed(2)) === openingNumber
  const canSubmit =
    name.trim().length > 0 &&
    Boolean(groupId) &&
    (mode === 'edit' || Boolean(selectedGroup)) &&
    openingValid &&
    !isPending

  function handleSubmit() {
    if (!canSubmit) return
    onSubmit({
      name: name.trim(),
      groupId,
      openingBalance: openingNumber,
      openingBalanceSide,
    })
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? 'Add Ledger' : 'Edit Ledger'}</DialogTitle>
          <DialogDescription>
            {mode === 'add'
              ? 'Create a custom ledger under a chart group.'
              : nameEditable
                ? 'Update ledger name or opening balance.'
                : 'System and farmer ledgers keep their name; you can update the opening balance.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="ledger-form"
          onSubmit={(event) => {
            event.preventDefault()
            handleSubmit()
          }}
        >
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="ledger-name">Name</FieldLabel>
              <Input
                id="ledger-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ledger name"
                maxLength={200}
                disabled={!nameEditable || isPending}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="ledger-group">Group</FieldLabel>
              <SearchableOptionCombobox
                id="ledger-group"
                name="groupId"
                value={groupId}
                onValueChange={handleGroupChange}
                onBlur={() => {}}
                isInvalid={false}
                placeholder="Select ledger group"
                emptyMessage="No groups found."
                options={groupOptions}
                sortedOptions={groupSorted}
                search={groupCombobox.search}
                setSearch={(search) => setGroupCombobox((current) => ({ ...current, search }))}
                open={groupCombobox.open}
                setOpen={(next) => setGroupCombobox((current) => ({ ...current, open: next }))}
                disabled={mode === 'edit' || isPending}
              />
              <FieldDescription>
                {selectedGroup
                  ? `${natureToLedgerType(selectedGroup.nature)} · ${selectedGroup.name}`
                  : 'Only child groups can hold ledgers.'}
              </FieldDescription>
            </Field>

            <Field data-invalid={!openingValid || undefined}>
              <FieldLabel htmlFor="ledger-opening">Opening balance</FieldLabel>
              <Input
                id="ledger-opening"
                type="number"
                step="0.01"
                min={0}
                inputMode="decimal"
                value={openingBalance}
                onChange={(event) => setOpeningBalance(event.target.value)}
                onWheel={(event) => event.currentTarget.blur()}
                aria-invalid={!openingValid || undefined}
                disabled={isPending}
              />
              {!openingValid ? (
                <FieldDescription className="text-destructive">
                  Enter a non-negative amount with at most 2 decimals.
                </FieldDescription>
              ) : null}
            </Field>

            <Field>
              <FieldLabel>Opening side</FieldLabel>
              <Select
                value={openingBalanceSide}
                onValueChange={(value) =>
                  setOpeningBalanceSide((value as DebitCreditSide | null) ?? 'debit')
                }
                items={[
                  { label: 'Debit', value: 'debit' },
                  { label: 'Credit', value: 'credit' },
                ]}
                disabled={isPending}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="debit">Debit</SelectItem>
                    <SelectItem value="credit">Credit</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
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
          <Button type="submit" form="ledger-form" disabled={!canSubmit}>
            {isPending ? 'Saving…' : mode === 'add' ? 'Add Ledger' : 'Save changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
