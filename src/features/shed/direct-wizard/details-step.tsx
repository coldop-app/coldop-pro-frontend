import { useCallback, useMemo, useState } from 'react'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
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
import { focusFirstInvalid, submitWith } from '@/features/incoming/wizard/wizard-utils'
import { zodGroupValidator } from '@/features/incoming/wizard/zod-validator'
import {
  createDefaultDirectShedQuantities,
  createDirectShedFormSchema,
  type DirectShedFormSchemaConfig,
} from '@/features/shed/schemas/direct-shed-form-schema'
import { DirectShedQuantitiesSection } from '@/features/shed/forms/direct-shed-quantities-section'
import { directShedWizardFormOptions } from '@/features/shed/direct-wizard/options'
import { AddFarmerDialog } from '@/features/people/components/add-farmer-dialog'
import type { FarmerStorageLink } from '@/features/people/types'
import type { BagSizeOption } from '@/components/bag-quantity-size-field'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

export const DirectShedDetailsStep = withForm({
  ...directShedWizardFormOptions,
  props: {
    onNext: () => {},
    farmerOptions: [] as ComboboxOption[],
    allFarmerLinks: [] as FarmerStorageLink[],
    commodityOptions: [] as ComboboxOption[],
    varietyOptions: [] as ComboboxOption[],
    shedOptions: [] as ComboboxOption[],
    bagSizeOptions: [] as BagSizeOption[],
    showCommoditySelect: false,
    enableWeightTracking: false,
    schemaConfig: { bagSizes: [], requireWeight: false } as DirectShedFormSchemaConfig,
    onCommodityChange: (_commodityId: string) => {},
    getBagSizeIdsForCommodity: (_commodityId: string) => [] as string[],
  },
  render: function DirectShedDetailsStepRender({
    form,
    onNext,
    farmerOptions,
    allFarmerLinks,
    commodityOptions,
    varietyOptions,
    shedOptions,
    bagSizeOptions,
    showCommoditySelect,
    enableWeightTracking,
    schemaConfig,
    onCommodityChange,
    getBagSizeIdsForCommodity,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId) ?? ''
    const [addFarmerOpen, setAddFarmerOpen] = useState(false)
    const [farmerSearch, setFarmerSearch] = useState('')
    const [farmerComboboxOpen, setFarmerComboboxOpen] = useState(false)
    const [commoditySearch, setCommoditySearch] = useState('')
    const [commodityComboboxOpen, setCommodityComboboxOpen] = useState(false)
    const [varietySearch, setVarietySearch] = useState('')
    const [varietyComboboxOpen, setVarietyComboboxOpen] = useState(false)
    const [shedSearch, setShedSearch] = useState('')
    const [shedComboboxOpen, setShedComboboxOpen] = useState(false)

    const detailsSchema = useMemo(
      () => createDirectShedFormSchema(schemaConfig),
      [schemaConfig],
    )
    const baseSchema = useMemo(
      () =>
        createDirectShedFormSchema({
          bagSizes: schemaConfig.bagSizes,
          requireWeight: false,
        }),
      [schemaConfig.bagSizes],
    )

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
    const sortedSheds = useMemo(
      () => filterAndSortOptions(shedSearch, shedOptions),
      [shedSearch, shedOptions],
    )

    const handleCommodityChange = useCallback(
      (commodityId: string) => {
        onCommodityChange(commodityId)
        const nextSizes = getBagSizeIdsForCommodity(commodityId)
        form.setFieldValue('directShedDetails.commodityId', commodityId)
        form.setFieldValue('directShedDetails.varietyId', '')
        form.setFieldValue(
          'directShedDetails.quantities',
          createDefaultDirectShedQuantities(nextSizes),
        )
        setVarietySearch('')
        setVarietyComboboxOpen(false)
      },
      [form, getBagSizeIdsForCommodity, onCommodityChange],
    )

    return (
      <>
        <form.FormGroup
          name="directShedDetails"
          validators={{ onDynamic: zodGroupValidator(detailsSchema) }}
          onGroupSubmit={onNext}
          onGroupSubmitInvalid={focusFirstInvalid}
        >
          {(group) => (
            <form
              id="direct-shed-details-step"
              noValidate
              className="space-y-8"
              onSubmit={submitWith(() => group.handleSubmit())}
            >
              <FieldGroup className="@container/field-group min-w-0 gap-10">
                <FieldSet>
                  <FieldLegend className="font-heading text-base font-semibold">
                    Shed details
                  </FieldLegend>
                  <FieldDescription>
                    Select the farmer, variety, shed destination, and date.
                  </FieldDescription>
                  <FieldGroup className="mt-5 grid grid-cols-1 gap-6">
                    <form.Field
                      name="directShedDetails.manualParchiNumber"
                      validators={{ onChange: baseSchema.shape.manualParchiNumber }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid} className="@md/field-group:max-w-sm">
                            <FieldLabel htmlFor={field.name}>Manual parchi no.</FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              onWheel={(event) => event.currentTarget.blur()}
                              aria-invalid={isInvalid}
                              placeholder="Optional"
                              className="tabular-nums"
                            />
                            <FieldDescription>
                              Optional reference number if used on the physical pass.
                            </FieldDescription>
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="directShedDetails.farmerAccountId"
                      validators={{ onChange: baseSchema.shape.farmerAccountId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="direct-shed-farmer">Farmer</FieldLabel>
                            <div className="flex gap-2">
                              <div className="min-w-0 flex-1">
                                <SearchableOptionCombobox
                                  id="direct-shed-farmer"
                                  name={field.name}
                                  value={field.state.value}
                                  onValueChange={field.handleChange}
                                  onBlur={field.handleBlur}
                                  isInvalid={isInvalid}
                                  placeholder="Search farmers…"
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
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>

                    {showCommoditySelect ? (
                      <form.Field
                        name="directShedDetails.commodityId"
                        validators={{ onChange: baseSchema.shape.commodityId }}
                      >
                        {(field) => {
                          const isInvalid = isFieldInvalid(field.state.meta)
                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor="direct-shed-commodity">Commodity</FieldLabel>
                              <SearchableOptionCombobox
                                id="direct-shed-commodity"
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
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )
                        }}
                      </form.Field>
                    ) : null}

                    <form.Field
                      name="directShedDetails.varietyId"
                      validators={{ onChange: baseSchema.shape.varietyId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="direct-shed-variety">Variety</FieldLabel>
                            <SearchableOptionCombobox
                              id="direct-shed-variety"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={field.handleChange}
                              onBlur={field.handleBlur}
                              isInvalid={isInvalid}
                              placeholder="Search varieties…"
                              emptyMessage="No varieties found."
                              options={varietyOptions}
                              sortedOptions={sortedVarieties}
                              search={varietySearch}
                              setSearch={setVarietySearch}
                              open={varietyComboboxOpen}
                              setOpen={setVarietyComboboxOpen}
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="directShedDetails.shedOptionId"
                      validators={{ onChange: baseSchema.shape.shedOptionId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="direct-shed-option">Shed</FieldLabel>
                            <SearchableOptionCombobox
                              id="direct-shed-option"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={field.handleChange}
                              onBlur={field.handleBlur}
                              isInvalid={isInvalid}
                              placeholder="Search sheds..."
                              emptyMessage="No shed options found."
                              options={shedOptions}
                              sortedOptions={sortedSheds}
                              search={shedSearch}
                              setSearch={setShedSearch}
                              open={shedComboboxOpen}
                              setOpen={setShedComboboxOpen}
                            />
                            <FieldDescription>
                              Named shed floor this material lands into.
                            </FieldDescription>
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="directShedDetails.date"
                      validators={{ onChange: baseSchema.shape.date }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid} className="@md/field-group:max-w-sm">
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
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>
                  </FieldGroup>
                </FieldSet>

                <DirectShedQuantitiesSection
                  form={form}
                  bagSizes={schemaConfig.bagSizes}
                  bagSizeOptions={bagSizeOptions}
                  enableWeightTracking={enableWeightTracking}
                  namePrefix="directShedDetails"
                />

                <FieldSet>
                  <FieldLegend className="font-heading text-base font-semibold">
                    Additional notes
                  </FieldLegend>
                  <FieldGroup className="mt-5">
                    <form.Field
                      name="directShedDetails.remarks"
                      validators={{ onChange: baseSchema.shape.remarks }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Remarks</FieldLabel>
                            <Textarea
                              id={field.name}
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                              placeholder="Optional notes"
                              rows={3}
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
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

        {organizationId ? (
          <AddFarmerDialog
            open={addFarmerOpen}
            onOpenChange={setAddFarmerOpen}
            organizationId={organizationId}
            links={allFarmerLinks}
            onSuccess={(link: FarmerStorageLink) => {
              form.setFieldValue('directShedDetails.farmerAccountId', link._id)
            }}
          />
        ) : null}
      </>
    )
  },
})
