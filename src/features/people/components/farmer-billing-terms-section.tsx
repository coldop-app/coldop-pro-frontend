import { format, parseISO, isValid } from "date-fns"
import { IndianRupeeIcon, PlusIcon, ReceiptIcon, Trash2Icon } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"

import { DatePickerInput } from "@/components/date-picker"
import {
  filterAndSortOptions,
  SearchableOptionCombobox,
  type ComboboxOption,
} from "@/components/searchable-option-combobox"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { commoditiesQueryOptions } from "@/features/settings/hooks/use-commodities"
import {
  billingCycles,
  ratePeriods,
  rateUnits,
  type BillingCycle,
  type FarmerBillingTermDraft,
  type RatePeriod,
  type RateUnit,
} from "@/features/people/types"

const inputClass = "text-base tabular-nums md:text-sm"

const rateUnitOptions: ComboboxOption[] = rateUnits.map((value) => ({
  id: value,
  label: value === "kg" ? "kg" : value.charAt(0).toUpperCase() + value.slice(1),
}))

const ratePeriodOptions: ComboboxOption[] = ratePeriods.map((value) => ({
  id: value,
  label: labelFromSnake(value),
}))

const billingCycleOptions: ComboboxOption[] = billingCycles.map((value) => ({
  id: value,
  label: labelFromSnake(value),
}))

function labelFromSnake(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function todayIsoDate() {
  return format(new Date(), "yyyy-MM-dd")
}

function parseIsoDate(value: string | null | undefined): Date | undefined {
  if (!value?.trim()) return undefined
  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : undefined
}

export function createEmptyBillingTerm(): FarmerBillingTermDraft {
  return {
    commodityId: "",
    rate: "",
    rateUnit: "bag",
    ratePeriod: "year",
    billingCycle: "on_inward",
    effectiveFrom: todayIsoDate(),
    effectiveTo: null,
  }
}

export type BillingTermFieldErrors = Partial<
  Record<"commodityId" | "rate" | "effectiveFrom" | "effectiveTo", string>
>

export type FarmerBillingTermsSectionProps = {
  organizationId: string
  terms: FarmerBillingTermDraft[]
  onChange: (terms: FarmerBillingTermDraft[]) => void
  errors?: BillingTermFieldErrors[]
  showErrors?: boolean
  baseId: string
}

export function FarmerBillingTermsSkeleton() {
  return (
    <section className="flex flex-col gap-4" aria-busy="true" aria-label="Loading billing terms">
      <div className="flex items-start gap-3">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-full max-w-md" />
          <Skeleton className="h-3 w-3/4 max-w-sm" />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-11 w-full rounded-2xl sm:h-9" />
      </div>
    </section>
  )
}

export function FarmerBillingTermsSection({
  organizationId,
  terms,
  onChange,
  errors = [],
  showErrors = false,
  baseId,
}: FarmerBillingTermsSectionProps) {
  const { data: commodities = [], isPending } = useQuery(
    commoditiesQueryOptions(organizationId),
  )

  const commodityOptions = useMemo<ComboboxOption[]>(
    () =>
      commodities
        .filter((commodity) => commodity.active)
        .map((commodity) => ({ id: commodity.id, label: commodity.name })),
    [commodities],
  )

  if (isPending) {
    return <FarmerBillingTermsSkeleton />
  }

  function updateTerm(index: number, patch: Partial<FarmerBillingTermDraft>) {
    onChange(terms.map((term, i) => (i === index ? { ...term, ...patch } : term)))
  }

  function removeTerm(index: number) {
    if (terms.length <= 1) return
    onChange(terms.filter((_, i) => i !== index))
  }

  function addTerm() {
    onChange([...terms, createEmptyBillingTerm()])
  }

  const canAddTerm = commodityOptions.length > 0

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-full">
          <ReceiptIcon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium leading-none">Billing terms</h3>
          <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">
            Set standing rent rates per commodity. Create farmer only stores these
            rates and opening books — rent is not charged here. The same commodity
            can have multiple non-overlapping windows; leave Effective to empty for
            the current open rate.
          </p>
        </div>
      </div>

      {commodityOptions.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Add at least one active commodity in Settings before configuring billing.
        </p>
      ) : null}

      {commodityOptions.length > 0 ? (
        <div className="flex flex-col gap-3">
          {terms.map((term, index) => (
            <BillingTermRow
              key={`${baseId}-term-${index}`}
              baseId={`${baseId}-term-${index}`}
              term={term}
              index={index}
              canRemove={terms.length > 1}
              commodityOptions={commodityOptions}
              errors={showErrors ? errors[index] : undefined}
              onChange={(patch) => updateTerm(index, patch)}
              onRemove={() => removeTerm(index)}
            />
          ))}

          <Button
            type="button"
            variant="outline"
            disabled={!canAddTerm}
            onClick={addTerm}
            className="h-11 w-full rounded-2xl sm:h-9 sm:rounded-3xl"
          >
            <PlusIcon className="size-4" />
            Add billing term
          </Button>
        </div>
      ) : null}
    </section>
  )
}

function BillingTermRow({
  baseId,
  term,
  index,
  canRemove,
  commodityOptions,
  errors,
  onChange,
  onRemove,
}: {
  baseId: string
  term: FarmerBillingTermDraft
  index: number
  canRemove: boolean
  commodityOptions: ComboboxOption[]
  errors?: BillingTermFieldErrors
  onChange: (patch: Partial<FarmerBillingTermDraft>) => void
  onRemove: () => void
}) {
  const [commoditySearch, setCommoditySearch] = useState("")
  const [commodityOpen, setCommodityOpen] = useState(false)
  const [unitSearch, setUnitSearch] = useState("")
  const [unitOpen, setUnitOpen] = useState(false)
  const [periodSearch, setPeriodSearch] = useState("")
  const [periodOpen, setPeriodOpen] = useState(false)
  const [cycleSearch, setCycleSearch] = useState("")
  const [cycleOpen, setCycleOpen] = useState(false)

  const sortedCommodityOptions = useMemo(
    () => filterAndSortOptions(commoditySearch, commodityOptions),
    [commoditySearch, commodityOptions],
  )
  const sortedUnitOptions = useMemo(
    () => filterAndSortOptions(unitSearch, rateUnitOptions),
    [unitSearch],
  )
  const sortedPeriodOptions = useMemo(
    () => filterAndSortOptions(periodSearch, ratePeriodOptions),
    [periodSearch],
  )
  const sortedCycleOptions = useMemo(
    () => filterAndSortOptions(cycleSearch, billingCycleOptions),
    [cycleSearch],
  )

  const ids = {
    commodity: `${baseId}-commodity`,
    rate: `${baseId}-rate`,
    unit: `${baseId}-unit`,
    period: `${baseId}-period`,
    cycle: `${baseId}-cycle`,
    effectiveFrom: `${baseId}-effective-from`,
    effectiveTo: `${baseId}-effective-to`,
  }

  return (
    <div className="border-border/80 bg-muted/20 relative rounded-2xl border p-3.5 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Term {index + 1}
        </span>
        {canRemove ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRemove}
            className="text-muted-foreground hover:text-destructive h-8 gap-1.5 rounded-xl px-2"
          >
            <Trash2Icon className="size-3.5" />
            Remove
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field className="sm:col-span-2" data-invalid={!!errors?.commodityId}>
          <FieldLabel htmlFor={ids.commodity}>
            Commodity <span className="text-destructive">*</span>
          </FieldLabel>
          <SearchableOptionCombobox
            id={ids.commodity}
            name={ids.commodity}
            value={term.commodityId}
            onValueChange={(value) => onChange({ commodityId: value })}
            onBlur={() => undefined}
            isInvalid={!!errors?.commodityId}
            placeholder="Select commodity"
            popupSearchPlaceholder="Search commodities"
            emptyMessage="No commodities found."
            options={commodityOptions}
            sortedOptions={sortedCommodityOptions}
            search={commoditySearch}
            setSearch={setCommoditySearch}
            open={commodityOpen}
            setOpen={setCommodityOpen}
          />
          {errors?.commodityId ? (
            <FieldError>{errors.commodityId}</FieldError>
          ) : null}
        </Field>

        <Field data-invalid={!!errors?.rate}>
          <FieldLabel htmlFor={ids.rate}>
            Rate <span className="text-destructive">*</span>
          </FieldLabel>
          <InputGroup className="h-11 rounded-2xl md:h-9 md:rounded-3xl">
            <InputGroupAddon>
              <IndianRupeeIcon />
            </InputGroupAddon>
            <InputGroupInput
              id={ids.rate}
              inputMode="decimal"
              value={term.rate}
              onChange={(event) =>
                onChange({ rate: event.target.value.replace(/[^\d.]/g, "") })
              }
              placeholder="0.00"
              autoComplete="off"
              aria-invalid={!!errors?.rate}
              className={inputClass}
            />
          </InputGroup>
          {errors?.rate ? <FieldError>{errors.rate}</FieldError> : null}
        </Field>

        <Field>
          <FieldLabel htmlFor={ids.unit}>Rate unit</FieldLabel>
          <SearchableOptionCombobox
            id={ids.unit}
            name={ids.unit}
            value={term.rateUnit}
            onValueChange={(value) => {
              if (value) onChange({ rateUnit: value as RateUnit })
            }}
            onBlur={() => undefined}
            isInvalid={false}
            placeholder="Select unit"
            popupSearchPlaceholder="Search units"
            emptyMessage="No units found."
            options={rateUnitOptions}
            sortedOptions={sortedUnitOptions}
            search={unitSearch}
            setSearch={setUnitSearch}
            open={unitOpen}
            setOpen={setUnitOpen}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={ids.period}>Rate period</FieldLabel>
          <SearchableOptionCombobox
            id={ids.period}
            name={ids.period}
            value={term.ratePeriod}
            onValueChange={(value) => {
              if (value) onChange({ ratePeriod: value as RatePeriod })
            }}
            onBlur={() => undefined}
            isInvalid={false}
            placeholder="Select period"
            popupSearchPlaceholder="Search periods"
            emptyMessage="No periods found."
            options={ratePeriodOptions}
            sortedOptions={sortedPeriodOptions}
            search={periodSearch}
            setSearch={setPeriodSearch}
            open={periodOpen}
            setOpen={setPeriodOpen}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={ids.cycle}>Billing cycle</FieldLabel>
          <SearchableOptionCombobox
            id={ids.cycle}
            name={ids.cycle}
            value={term.billingCycle}
            onValueChange={(value) => {
              if (value) onChange({ billingCycle: value as BillingCycle })
            }}
            onBlur={() => undefined}
            isInvalid={false}
            placeholder="Select cycle"
            popupSearchPlaceholder="Search cycles"
            emptyMessage="No cycles found."
            options={billingCycleOptions}
            sortedOptions={sortedCycleOptions}
            search={cycleSearch}
            setSearch={setCycleSearch}
            open={cycleOpen}
            setOpen={setCycleOpen}
          />
        </Field>

        <Field data-invalid={!!errors?.effectiveFrom}>
          <FieldLabel htmlFor={ids.effectiveFrom}>
            Effective from <span className="text-destructive">*</span>
          </FieldLabel>
          <DatePickerInput
            id={ids.effectiveFrom}
            value={parseIsoDate(term.effectiveFrom)}
            onChange={(date) =>
              onChange({ effectiveFrom: date ? format(date, "yyyy-MM-dd") : "" })
            }
            placeholder="Pick a date"
            aria-invalid={!!errors?.effectiveFrom}
          />
          {errors?.effectiveFrom ? (
            <FieldError>{errors.effectiveFrom}</FieldError>
          ) : null}
        </Field>

        <Field data-invalid={!!errors?.effectiveTo}>
          <FieldLabel htmlFor={ids.effectiveTo}>Effective to</FieldLabel>
          <DatePickerInput
            id={ids.effectiveTo}
            value={parseIsoDate(term.effectiveTo)}
            onChange={(date) =>
              onChange({
                effectiveTo: date ? format(date, "yyyy-MM-dd") : null,
              })
            }
            placeholder="Open rate"
            aria-invalid={!!errors?.effectiveTo}
          />
          {errors?.effectiveTo ? (
            <FieldError>{errors.effectiveTo}</FieldError>
          ) : (
            <FieldDescription className="text-xs">
              Leave empty for the current open rate.
            </FieldDescription>
          )}
        </Field>
      </div>
    </div>
  )
}
