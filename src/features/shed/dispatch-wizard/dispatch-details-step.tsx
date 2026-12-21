import { useMemo, useState } from 'react'
import { DatePickerInput } from '@/components/date-picker'
import {
  SearchableOptionCombobox,
  filterAndSortOptions,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ShedDispatchBagLinesSection } from '@/features/shed/dispatch-wizard/shed-dispatch-bag-lines-section'
import { ShedDispatchStockSummary } from '@/features/shed/dispatch-wizard/shed-dispatch-stock-summary'
import {
  sumShedDispatchQuantityIssued,
  type ShedDispatchFormValues,
} from '@/features/shed/schemas/shed-dispatch-form-schema'
import type { ShedDispatchStockSummary as ShedDispatchStockSummaryData } from '@/features/shed/utils/build-shed-dispatch-stock-summary'
import {
  normalizeUppercase,
  numericInputProps,
  parseOptionalNumber,
  TRUCK_NUMBER_MAX_LENGTH,
} from '@/lib/form-utils'

type DispatchDetailsStepProps = {
  values: ShedDispatchFormValues
  onChange: (patch: Partial<ShedDispatchFormValues>) => void
  farmerOptions: ComboboxOption[]
  varietyOptions: ComboboxOption[]
  stockSummary: ShedDispatchStockSummaryData | null
  stockSummaryLoading: boolean
  stockSummaryError: unknown
  onRetryStockSummary: () => void
  onDispatchKindChange: (kind: 'farmer' | 'owner') => void
  onNext: () => void
  hideOwnerDispatch?: boolean
}

/** Step 1: kind, farmer, truck/route, bag lines. */
export function DispatchDetailsStep({
  values,
  onChange,
  farmerOptions,
  varietyOptions,
  stockSummary,
  stockSummaryLoading,
  stockSummaryError,
  onRetryStockSummary,
  onDispatchKindChange,
  onNext,
  hideOwnerDispatch = false,
}: DispatchDetailsStepProps) {
  const [farmerSearch, setFarmerSearch] = useState('')
  const [farmerOpen, setFarmerOpen] = useState(false)
  const sortedFarmers = useMemo(
    () => filterAndSortOptions(farmerSearch, farmerOptions),
    [farmerSearch, farmerOptions],
  )

  return (
    <form
      id="shed-dispatch-details-step"
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onNext()
      }}
    >
      <FieldSet>
        <FieldLegend>Dispatch kind</FieldLegend>
        <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant={values.dispatchKind === 'farmer' ? 'default' : 'outline'}
            onClick={() => {
              onChange({ dispatchKind: 'farmer' })
              onDispatchKindChange('farmer')
            }}
          >
            Farmer
          </Button>
          {hideOwnerDispatch ? null : (
            <Button
              type="button"
              variant={values.dispatchKind === 'owner' ? 'default' : 'outline'}
              onClick={() => {
                onChange({ dispatchKind: 'owner', farmerAccountId: '' })
                onDispatchKindChange('owner')
              }}
            >
              Owner (Owned stock)
            </Button>
          )}
        </FieldGroup>
      </FieldSet>

      {values.dispatchKind === 'farmer' ? (
        <Field>
          <FieldLabel htmlFor="shed-dispatch-farmer">Farmer</FieldLabel>
          <SearchableOptionCombobox
            id="shed-dispatch-farmer"
            name="farmerAccountId"
            value={values.farmerAccountId}
            onValueChange={(value) => onChange({ farmerAccountId: value })}
            onBlur={() => undefined}
            isInvalid={false}
            placeholder="Select farmer"
            emptyMessage="No farmers found."
            options={farmerOptions}
            sortedOptions={sortedFarmers}
            search={farmerSearch}
            setSearch={setFarmerSearch}
            open={farmerOpen}
            setOpen={setFarmerOpen}
          />
        </Field>
      ) : null}

      <FieldSet>
        <FieldLegend>Document</FieldLegend>
        <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <DatePickerInput
              id="shed-dispatch-date"
              label="Entry date"
              value={values.date ? new Date(values.date) : undefined}
              onChange={(date) => onChange({ date: date ? date.toISOString() : '' })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-manual">Manual gate pass no.</FieldLabel>
            <Input
              id="shed-dispatch-manual"
              value={values.manualGatePassNo}
              onChange={(event) => onChange({ manualGatePassNo: event.target.value })}
            />
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Transport</FieldLegend>
        <FieldGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="shed-dispatch-from">From</FieldLabel>
            <Input
              id="shed-dispatch-from"
              value={values.from}
              onChange={(event) => onChange({ from: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-to">To</FieldLabel>
            <Input
              id="shed-dispatch-to"
              value={values.to}
              onChange={(event) => onChange({ to: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-truck">Truck number</FieldLabel>
            <Input
              id="shed-dispatch-truck"
              value={values.truckNumber}
              maxLength={TRUCK_NUMBER_MAX_LENGTH}
              onChange={(event) =>
                onChange({ truckNumber: normalizeUppercase(event.target.value) })
              }
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-transport">Transport company</FieldLabel>
            <Input
              id="shed-dispatch-transport"
              value={values.transportCompany}
              onChange={(event) => onChange({ transportCompany: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-driver">Driver name</FieldLabel>
            <Input
              id="shed-dispatch-driver"
              value={values.driverName}
              onChange={(event) => onChange({ driverName: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-mobile">Driver mobile</FieldLabel>
            <Input
              id="shed-dispatch-mobile"
              value={values.driverMobile}
              onChange={(event) => onChange({ driverMobile: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-ls">L.S. no.</FieldLabel>
            <Input
              id="shed-dispatch-ls"
              value={values.lsNo}
              onChange={(event) => onChange({ lsNo: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="shed-dispatch-net-weight">Net weight (kg)</FieldLabel>
            <Input
              id="shed-dispatch-net-weight"
              {...numericInputProps}
              value={values.netWeight ?? ''}
              onChange={(event) =>
                onChange({ netWeight: parseOptionalNumber(event.target.value) })
              }
            />
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSeparator />

      <ShedDispatchStockSummary
        dispatchKind={values.dispatchKind}
        farmerSelected={Boolean(values.farmerAccountId)}
        summary={stockSummary}
        isLoading={stockSummaryLoading}
        error={stockSummaryError}
        onRetry={onRetryStockSummary}
      />

      <FieldSeparator />

      <ShedDispatchBagLinesSection
        bagLines={values.bagLines}
        varietyOptions={varietyOptions}
        onChange={(bagLines) => onChange({ bagLines })}
      />

      <p className="text-muted-foreground text-sm">
        Total bags:{' '}
        <span className="text-foreground font-semibold tabular-nums">
          {sumShedDispatchQuantityIssued(values.bagLines).toLocaleString('en-IN')}
        </span>
      </p>

      <Field>
        <FieldLabel htmlFor="shed-dispatch-remarks">Remarks</FieldLabel>
        <Textarea
          id="shed-dispatch-remarks"
          value={values.remarks}
          maxLength={500}
          onChange={(event) => onChange({ remarks: event.target.value })}
        />
      </Field>
    </form>
  )
}
