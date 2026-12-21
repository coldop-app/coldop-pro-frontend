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
import type { Ledger, LedgerChartType, LedgerType } from '@/features/finances/types'

export type LedgerFormValues = {
  name: string
  type: LedgerType
  subType: string
  category: string
  openingBalance: number
}

type LedgerFormDialogProps = {
  onOpenChange: (open: boolean) => void
  mode: 'add' | 'edit'
  ledger?: Ledger | null
  chart: LedgerChartType[]
  nameEditable?: boolean
  classificationEditable?: boolean
  isPending: boolean
  onSubmit: (values: LedgerFormValues) => void
}

type ComboboxUiState = { search: string; open: boolean }

const emptyCombobox = (): ComboboxUiState => ({ search: '', open: false })

/** Mount with a `key` per open so fields start from `ledger`. Parent closes on success. */
export function LedgerFormDialog({
  onOpenChange,
  mode,
  ledger,
  chart,
  nameEditable = true,
  classificationEditable = true,
  isPending,
  onSubmit,
}: LedgerFormDialogProps) {
  const [name, setName] = useState(ledger?.name ?? '')
  const [type, setType] = useState<LedgerType | ''>(ledger?.type ?? '')
  const [subType, setSubType] = useState(ledger?.subType ?? '')
  const [category, setCategory] = useState(ledger?.category ?? '')
  const [openingBalance, setOpeningBalance] = useState(
    ledger && ledger.openingBalance !== 0 ? String(ledger.openingBalance) : '',
  )
  const [typeCombobox, setTypeCombobox] = useState(emptyCombobox)
  const [subTypeCombobox, setSubTypeCombobox] = useState(emptyCombobox)
  const [categoryCombobox, setCategoryCombobox] = useState(emptyCombobox)

  const typeOptions: ComboboxOption[] = useMemo(
    () => chart.map((entry) => ({ id: entry.type, label: entry.type })),
    [chart],
  )
  const selectedType = chart.find((entry) => entry.type === type)
  const subTypeOptions: ComboboxOption[] = useMemo(
    () =>
      (selectedType?.subTypes ?? []).map((entry) => ({
        id: entry.name,
        label: entry.name,
      })),
    [selectedType],
  )
  const selectedSubType = selectedType?.subTypes.find((entry) => entry.name === subType)
  const categoryOptions: ComboboxOption[] = useMemo(
    () =>
      (selectedSubType?.categories ?? []).map((entry) => ({
        id: entry,
        label: entry,
      })),
    [selectedSubType],
  )

  const typeSorted = useMemo(
    () => filterAndSortOptions(typeCombobox.search, typeOptions),
    [typeCombobox.search, typeOptions],
  )
  const subTypeSorted = useMemo(
    () => filterAndSortOptions(subTypeCombobox.search, subTypeOptions),
    [subTypeCombobox.search, subTypeOptions],
  )
  const categorySorted = useMemo(
    () => filterAndSortOptions(categoryCombobox.search, categoryOptions),
    [categoryCombobox.search, categoryOptions],
  )

  function handleTypeChange(nextType: string) {
    setType(nextType as LedgerType)
    setSubType('')
    setCategory('')
  }

  function handleSubTypeChange(nextSubType: string) {
    setSubType(nextSubType)
    setCategory('')
  }

  const openingNumber = openingBalance.trim() === '' ? 0 : Number(openingBalance)
  const openingValid =
    Number.isFinite(openingNumber) &&
    openingNumber >= 0 &&
    Number(openingNumber.toFixed(2)) === openingNumber
  const classificationReady = Boolean(type && subType && category)
  const canSubmit =
    name.trim().length > 0 && classificationReady && openingValid && !isPending
  const fieldsLocked = !classificationEditable || isPending

  function handleSubmit() {
    if (!canSubmit || !type) return
    onSubmit({
      name: name.trim(),
      type,
      subType,
      category,
      openingBalance: openingNumber,
    })
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? 'Add Ledger' : 'Edit Ledger'}</DialogTitle>
          <DialogDescription>
            {mode === 'add'
              ? 'Create a new ledger with type, category, and optional opening balance.'
              : nameEditable
                ? 'Update ledger name, classification, or opening balance.'
                : 'System, farmer, and party ledgers keep their name and classification; you can update the opening balance.'}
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
                placeholder="e.g. Cash A/c"
                maxLength={200}
                disabled={!nameEditable || isPending}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="ledger-type">Type</FieldLabel>
              <SearchableOptionCombobox
                id="ledger-type"
                name="type"
                value={type}
                onValueChange={handleTypeChange}
                onBlur={() => {}}
                isInvalid={false}
                placeholder="Select type"
                emptyMessage="No types found."
                options={typeOptions}
                sortedOptions={typeSorted}
                search={typeCombobox.search}
                setSearch={(search) => setTypeCombobox((current) => ({ ...current, search }))}
                open={typeCombobox.open}
                setOpen={(next) => setTypeCombobox((current) => ({ ...current, open: next }))}
                disabled={fieldsLocked}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="ledger-sub-type">Sub type</FieldLabel>
              <SearchableOptionCombobox
                id="ledger-sub-type"
                name="subType"
                value={subType}
                onValueChange={handleSubTypeChange}
                onBlur={() => {}}
                isInvalid={false}
                placeholder={type ? 'Select sub type' : 'Select type first'}
                emptyMessage="No sub types found."
                options={subTypeOptions}
                sortedOptions={subTypeSorted}
                search={subTypeCombobox.search}
                setSearch={(search) =>
                  setSubTypeCombobox((current) => ({ ...current, search }))
                }
                open={subTypeCombobox.open}
                setOpen={(next) =>
                  setSubTypeCombobox((current) => ({ ...current, open: next }))
                }
                disabled={fieldsLocked || !type}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="ledger-category">Category</FieldLabel>
              <SearchableOptionCombobox
                id="ledger-category"
                name="category"
                value={category}
                onValueChange={setCategory}
                onBlur={() => {}}
                isInvalid={false}
                placeholder={
                  type && subType ? 'Select category' : 'Select type and sub type first'
                }
                emptyMessage="No categories found."
                options={categoryOptions}
                sortedOptions={categorySorted}
                search={categoryCombobox.search}
                setSearch={(search) =>
                  setCategoryCombobox((current) => ({ ...current, search }))
                }
                open={categoryCombobox.open}
                setOpen={(next) =>
                  setCategoryCombobox((current) => ({ ...current, open: next }))
                }
                disabled={fieldsLocked || !type || !subType}
              />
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
              ) : (
                <FieldDescription>Optional. Leave blank for zero.</FieldDescription>
              )}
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
