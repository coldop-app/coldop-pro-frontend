import { useCallback, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DatePickerInput } from '@/components/date-picker'
import {
  SearchableOptionCombobox,
  filterAndSortOptions,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import { IncomingQuantitiesSection } from '@/features/incoming/forms/incoming-quantities-section'
import type { IncomingFormApi } from '@/features/incoming/forms/use-incoming-form'
import {
  createQuantitiesForSizeIds,
  getActiveSizesForCommodity,
  getCommodityById,
  getBagSizeIdsForCommodity,
  shouldShowCommoditySelect,
  shouldShowStockFilter,
  toComboboxOptions,
  activeStockFilterOptions,
} from '@/features/incoming/utils/incoming-preferences'
import { resolveMarkaPrefix } from '@/features/incoming/utils/marka-lot-number'
import { AddFarmerDialog } from '@/features/people/components/add-farmer-dialog'
import { farmersQueryKey } from '@/features/people/hooks/use-farmers'
import type { FarmerListItem, FarmerStorageLink } from '@/features/people/types'
import type { ChamberWithFloors, ColdStoragePreferences, Commodity } from '@/features/settings/types'
import { withForm } from '@/lib/form/form'
import { normalizeUppercase, TRUCK_NUMBER_MAX_LENGTH } from '@/lib/form-utils'
import { incomingWizardFormOptions } from '@/features/incoming/wizard/options'
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { zodGroupValidator } from '@/features/incoming/wizard/zod-validator'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

type GatePassSchema = ReturnType<
  typeof import('@/features/incoming/schemas/incoming-form-schema').createIncomingFormSchema
>

export const GatePassStep = withForm({
  ...incomingWizardFormOptions,
  props: {
    onNext: () => {},
    gatePassSchema: undefined as unknown as GatePassSchema,
    commodities: [] as Commodity[],
    farmerLinks: [] as FarmerStorageLink[],
    allFarmerLinks: [] as FarmerStorageLink[],
    chambers: [] as ChamberWithFloors[],
    coldStoragePreferences: {} as ColdStoragePreferences,
    organizationId: '',
    nextGatePassNumber: undefined as number | undefined,
    enableWeightTracking: false,
    customMarkaEnabled: false,
    markaFormat: null as string | null,
    quantityLockedRowIds: undefined as ReadonlySet<string> | undefined,
  },
  render: function GatePassStepRender({
    form,
    onNext,
    gatePassSchema,
    commodities,
    farmerLinks,
    allFarmerLinks,
    chambers,
    coldStoragePreferences,
    organizationId,
    nextGatePassNumber,
    quantityLockedRowIds,
    enableWeightTracking,
    customMarkaEnabled,
    markaFormat,
  }) {
    const activeCommodities = useMemo(
      () => commodities.filter((commodity) => commodity.active),
      [commodities],
    )
    const showCommoditySelect = shouldShowCommoditySelect(activeCommodities)
    const showStockFilter = shouldShowStockFilter(coldStoragePreferences)

    const [selectedCommodityId, setSelectedCommodityId] = useState(
      () => form.state.values.gatePass.commodity,
    )
    const resolvedCommodityId =
      selectedCommodityId || form.state.values.gatePass.commodity

    const selectedCommodity = useMemo(
      () => getCommodityById(activeCommodities, resolvedCommodityId),
      [activeCommodities, resolvedCommodityId],
    )
    const varietyOptions = useMemo(
      () =>
        toComboboxOptions(
          (selectedCommodity?.varieties ?? []).filter((variety) => variety.active),
        ),
      [selectedCommodity],
    )
    const stockFilterOptions = useMemo(
      () =>
        toComboboxOptions(
          activeStockFilterOptions(coldStoragePreferences.stockFilterOptions).map((option) => ({
            id: option.id,
            label: option.label,
          })),
        ),
      [coldStoragePreferences.stockFilterOptions],
    )
    const commodityOptions = useMemo(
      () => toComboboxOptions(activeCommodities),
      [activeCommodities],
    )
    const bagSizeOptions = useMemo(
      () =>
        getActiveSizesForCommodity(selectedCommodity).map((size) => ({
          id: size.id,
          label: size.name,
        })),
      [selectedCommodity],
    )
    const bagSizes = useMemo(() => bagSizeOptions.map((option) => option.id), [bagSizeOptions])

    const farmerOptions = useMemo<ComboboxOption[]>(
      () =>
        farmerLinks.map((link) => ({
          id: link._id,
          label: `${link.name} — Acct #${link.accountNumber}`,
        })),
      [farmerLinks],
    )

    const queryClient = useQueryClient()
    const [addFarmerOpen, setAddFarmerOpen] = useState(false)
    const [farmerSearch, setFarmerSearch] = useState('')
    const [farmerComboboxOpen, setFarmerComboboxOpen] = useState(false)
    const [commoditySearch, setCommoditySearch] = useState('')
    const [commodityComboboxOpen, setCommodityComboboxOpen] = useState(false)
    const [varietySearch, setVarietySearch] = useState('')
    const [varietyComboboxOpen, setVarietyComboboxOpen] = useState(false)
    const [stockFilterSearch, setStockFilterSearch] = useState('')
    const [stockFilterComboboxOpen, setStockFilterComboboxOpen] = useState(false)

    const sortedFarmers = useMemo(
      () => filterAndSortOptions(farmerSearch, farmerOptions),
      [farmerSearch, farmerOptions],
    )
    const sortedCommodities = useMemo(
      () => filterAndSortOptions(commoditySearch, commodityOptions),
      [commoditySearch, commodityOptions],
    )
    const sortedVarieties = useMemo(
      () => filterAndSortOptions(varietySearch, varietyOptions),
      [varietySearch, varietyOptions],
    )
    const sortedStockFilters = useMemo(
      () => filterAndSortOptions(stockFilterSearch, stockFilterOptions),
      [stockFilterSearch, stockFilterOptions],
    )

    const resetCropComboboxState = useCallback(() => {
      setCommoditySearch('')
      setCommodityComboboxOpen(false)
      setVarietySearch('')
      setVarietyComboboxOpen(false)
      setStockFilterSearch('')
      setStockFilterComboboxOpen(false)
    }, [])

    const handleCommodityChange = useCallback(
      (commodityId: string) => {
        const commodity = getCommodityById(activeCommodities, commodityId)
        setSelectedCommodityId(commodityId)
        form.setFieldValue('gatePass.variety', '')
        form.setFieldValue('gatePass.stockFilter', '')
        form.setFieldValue(
          'gatePass.quantities',
          createQuantitiesForSizeIds(getBagSizeIdsForCommodity(commodity)),
        )
        resetCropComboboxState()
      },
      [activeCommodities, form, resetCropComboboxState],
    )

    return (
      <>
        <form.FormGroup
          name="gatePass"
          validators={{ onDynamic: zodGroupValidator(gatePassSchema) }}
          onGroupSubmit={onNext}
          onGroupSubmitInvalid={focusFirstInvalid}
        >
          {(group) => (
            <form
              id="incoming-gate-pass-step"
              noValidate
              className="space-y-6"
              onSubmit={submitWith(() => group.handleSubmit())}
            >
              <FieldGroup className="@container/field-group gap-6">
                <FieldSet>
                  <FieldLegend className="font-heading text-base font-semibold">
                    General Information
                  </FieldLegend>
                  <FieldDescription>
                    Gate pass reference, date, and linked farmer account.
                  </FieldDescription>
                  <FieldGroup className="mt-4 grid grid-cols-1 gap-4 @md/field-group:grid-cols-2">
                    <form.Field
                      name="gatePass.manualParchiNumber"
                      validators={{ onChange: gatePassSchema.shape.manualParchiNumber }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Manual parchi no.</FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                              placeholder="e.g. P-42 (optional)"
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="gatePass.date"
                      validators={{ onChange: gatePassSchema.shape.date }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <DatePickerInput
                              id={field.name}
                              label="Date"
                              value={field.state.value ? new Date(field.state.value) : undefined}
                              onChange={(date) =>
                                field.handleChange(date ? date.toISOString() : '')
                              }
                              onBlur={field.handleBlur}
                              aria-invalid={isInvalid}
                              placeholder="Pick a date"
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="gatePass.truckNumber"
                      validators={{ onChange: gatePassSchema.shape.truckNumber }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="create-incoming-truck-number">
                              Truck number
                            </FieldLabel>
                            <Input
                              id="create-incoming-truck-number"
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) =>
                                field.handleChange(normalizeUppercase(event.target.value))
                              }
                              aria-invalid={isInvalid}
                              placeholder="e.g. HR-26-AB-1234 (optional)"
                              className="uppercase"
                              maxLength={TRUCK_NUMBER_MAX_LENGTH}
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="gatePass.farmerAccountId"
                      validators={{ onChange: gatePassSchema.shape.farmerAccountId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid} className="@md/field-group:col-span-2">
                            <FieldLabel htmlFor="create-incoming-farmer">Farmer</FieldLabel>
                            <div className="flex gap-2">
                              <div className="min-w-0 flex-1">
                                <SearchableOptionCombobox
                                  id="create-incoming-farmer"
                                  name={field.name}
                                  value={field.state.value}
                                  onValueChange={field.handleChange}
                                  onBlur={field.handleBlur}
                                  isInvalid={isInvalid}
                                  placeholder="Search farmers..."
                                  emptyMessage="No farmers found."
                                  options={farmerOptions}
                                  sortedOptions={sortedFarmers}
                                  search={farmerSearch}
                                  setSearch={setFarmerSearch}
                                  open={farmerComboboxOpen}
                                  setOpen={setFarmerComboboxOpen}
                                />
                              </div>
                              <Button
                                type="button"
                                variant="secondary"
                                className="h-auto min-h-9 shrink-0 gap-1.5 px-3"
                                onClick={() => setAddFarmerOpen(true)}
                                aria-label="Add farmer"
                              >
                                <UserPlus className="size-4 shrink-0" />
                                <span className="hidden sm:inline">Add Farmer</span>
                              </Button>
                            </div>
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>
                  </FieldGroup>
                </FieldSet>

                <FieldSeparator />

                <FieldSet>
                  <FieldLegend className="font-heading text-base font-semibold">
                    Crop Information
                  </FieldLegend>
                  <FieldDescription>
                    Commodity, variety, and stock attributes for incoming crop.
                  </FieldDescription>
                  <FieldGroup className="mt-4 grid grid-cols-1 gap-4 @md/field-group:grid-cols-2">
                    {/* Always mount commodity for FormGroup validators (hide when not needed). */}
                    <form.Field
                      name="gatePass.commodity"
                      validators={{ onChange: gatePassSchema.shape.commodity }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        if (!showCommoditySelect) {
                          return (
                            <input
                              type="hidden"
                              name={field.name}
                              value={field.state.value}
                              readOnly
                              aria-hidden
                            />
                          )
                        }
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="create-incoming-commodity">Commodity</FieldLabel>
                            <SearchableOptionCombobox
                              id="create-incoming-commodity"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={(value) => {
                                field.handleChange(value)
                                handleCommodityChange(value)
                              }}
                              onBlur={field.handleBlur}
                              isInvalid={isInvalid}
                              placeholder="Search commodities..."
                              emptyMessage="No commodities found."
                              options={commodityOptions}
                              sortedOptions={sortedCommodities}
                              search={commoditySearch}
                              setSearch={setCommoditySearch}
                              open={commodityComboboxOpen}
                              setOpen={setCommodityComboboxOpen}
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="gatePass.variety"
                      validators={{ onChange: gatePassSchema.shape.variety }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="create-incoming-variety">Variety</FieldLabel>
                            <SearchableOptionCombobox
                              id="create-incoming-variety"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={field.handleChange}
                              onBlur={field.handleBlur}
                              isInvalid={isInvalid}
                              placeholder="Search varieties..."
                              emptyMessage="No varieties found."
                              options={varietyOptions}
                              sortedOptions={sortedVarieties}
                              search={varietySearch}
                              setSearch={setVarietySearch}
                              open={varietyComboboxOpen}
                              setOpen={setVarietyComboboxOpen}
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="gatePass.stockFilter"
                      validators={{ onChange: gatePassSchema.shape.stockFilter }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        if (!showStockFilter) {
                          return (
                            <input
                              type="hidden"
                              name={field.name}
                              value={field.state.value}
                              readOnly
                              aria-hidden
                            />
                          )
                        }
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="create-incoming-stock-filter">
                              Stock filter
                            </FieldLabel>
                            <SearchableOptionCombobox
                              id="create-incoming-stock-filter"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={field.handleChange}
                              onBlur={field.handleBlur}
                              isInvalid={isInvalid}
                              placeholder="Search stock filters..."
                              emptyMessage="No stock filters found."
                              options={stockFilterOptions}
                              sortedOptions={sortedStockFilters}
                              search={stockFilterSearch}
                              setSearch={setStockFilterSearch}
                              open={stockFilterComboboxOpen}
                              setOpen={setStockFilterComboboxOpen}
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>
                  </FieldGroup>
                </FieldSet>

                <FieldSeparator />

                <form.Subscribe
                  selector={(state) => ({
                    farmerAccountId: state.values.gatePass.farmerAccountId,
                    manualParchiNumber: state.values.gatePass.manualParchiNumber,
                  })}
                >
                  {({ farmerAccountId, manualParchiNumber }) => {
                    const accountNumber = farmerLinks.find(
                      (link) => link._id === farmerAccountId,
                    )?.accountNumber
                    const markaPrefix = customMarkaEnabled
                      ? resolveMarkaPrefix({
                          markaFormat,
                          accountNumber,
                          manualParchiNumber,
                          nextGatePassNumber,
                        })
                      : null

                    return (
                      <IncomingQuantitiesSection
                        form={form as unknown as IncomingFormApi}
                        bagSizes={bagSizes}
                        bagSizeOptions={bagSizeOptions}
                        chambers={chambers}
                        farmerStorageLinks={farmerLinks}
                        enableWeightTracking={enableWeightTracking}
                        customMarkaEnabled={customMarkaEnabled}
                        markaPrefix={markaPrefix}
                        quantityLockedRowIds={quantityLockedRowIds}
                      />
                    )
                  }}
                </form.Subscribe>

                <FieldSeparator />

                <FieldSet>
                  <FieldLegend className="font-heading text-base font-semibold">
                    Additional Notes
                  </FieldLegend>
                  <FieldGroup className="mt-4">
                    <form.Field name="gatePass.remarks">
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name} className="sr-only">
                              Remarks
                            </FieldLabel>
                            <Textarea
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                              placeholder="Add any additional comments or observations (optional)"
                              className="min-h-[120px] resize-y"
                            />
                            {isInvalid && <FieldError errors={field.state.meta.errors} />}
                          </Field>
                        )
                      }}
                    </form.Field>
                  </FieldGroup>
                </FieldSet>
              </FieldGroup>

              <div className="hidden" aria-hidden>
                <button type="submit" disabled={group.state.meta.isSubmitting}>
                  Next
                </button>
              </div>
            </form>
          )}
        </form.FormGroup>

        <AddFarmerDialog
          open={addFarmerOpen}
          onOpenChange={setAddFarmerOpen}
          organizationId={organizationId}
          links={allFarmerLinks}
          onSuccess={(link: FarmerStorageLink) => {
            // Seed the list so the new farmer is selectable before the refetch lands.
            const item: FarmerListItem = {
              id: link._id,
              localName: link.name,
              accountNumber: String(link.accountNumber),
              phoneNumber: link.mobileNumber || null,
              address: link.address,
              status: link.isActive ? 'active' : 'inactive',
              createdAt: link.createdAt ?? new Date().toISOString(),
              rate: link.costPerBag,
              rateUnit: link.rateUnit ?? 'bag',
            }
            queryClient.setQueryData<FarmerListItem[]>(
              [...farmersQueryKey, organizationId],
              (current) =>
                current?.some((farmer) => farmer.id === item.id)
                  ? current
                  : [...(current ?? []), item],
            )
            form.setFieldValue('gatePass.farmerAccountId', link._id)
          }}
        />
      </>
    )
  },
})
