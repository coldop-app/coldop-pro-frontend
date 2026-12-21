import { useCallback, useMemo, useState } from 'react'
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
import { createDefaultDirectShedQuantities } from '@/features/shed/schemas/direct-shed-form-schema'
import {
  createReceivingFormSchema,
  type ReceivingFormSchemaConfig,
} from '@/features/shed/schemas/receiving-form-schema'
import { DirectShedQuantitiesSection } from '@/features/shed/forms/direct-shed-quantities-section'
import { receivingWizardFormOptions } from '@/features/shed/receiving-wizard/options'
import type { BagSizeOption } from '@/components/bag-quantity-size-field'
import { withForm } from '@/lib/form/form'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

export const ReceivingDetailsStep = withForm({
  ...receivingWizardFormOptions,
  props: {
    onNext: () => {},
    ledgerOptions: [] as ComboboxOption[],
    commodityOptions: [] as ComboboxOption[],
    varietyOptions: [] as ComboboxOption[],
    shedOptions: [] as ComboboxOption[],
    bagSizeOptions: [] as BagSizeOption[],
    showCommoditySelect: false,
    schemaConfig: { bagSizes: [], requireWeight: false } as ReceivingFormSchemaConfig,
    onCommodityChange: (_commodityId: string) => {},
    getBagSizeIdsForCommodity: (_commodityId: string) => [] as string[],
  },
  render: function ReceivingDetailsStepRender({
    form,
    onNext,
    ledgerOptions,
    commodityOptions,
    varietyOptions,
    shedOptions,
    bagSizeOptions,
    showCommoditySelect,
    schemaConfig,
    onCommodityChange,
    getBagSizeIdsForCommodity,
  }) {
    const [ledgerSearch, setLedgerSearch] = useState('')
    const [ledgerComboboxOpen, setLedgerComboboxOpen] = useState(false)
    const [commoditySearch, setCommoditySearch] = useState('')
    const [commodityComboboxOpen, setCommodityComboboxOpen] = useState(false)
    const [varietySearch, setVarietySearch] = useState('')
    const [varietyComboboxOpen, setVarietyComboboxOpen] = useState(false)
    const [shedSearch, setShedSearch] = useState('')
    const [shedComboboxOpen, setShedComboboxOpen] = useState(false)

    const detailsSchema = useMemo(
      () => createReceivingFormSchema(schemaConfig),
      [schemaConfig],
    )

    const sortedLedgers = useMemo(
      () => filterAndSortOptions(ledgerSearch, ledgerOptions),
      [ledgerSearch, ledgerOptions],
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
        form.setFieldValue('receivingDetails.commodityId', commodityId)
        form.setFieldValue('receivingDetails.varietyId', '')
        form.setFieldValue(
          'receivingDetails.quantities',
          createDefaultDirectShedQuantities(nextSizes),
        )
        setVarietySearch('')
        setVarietyComboboxOpen(false)
      },
      [form, getBagSizeIdsForCommodity, onCommodityChange],
    )

    return (
      <form.FormGroup
        name="receivingDetails"
        validators={{ onDynamic: zodGroupValidator(detailsSchema) }}
        onGroupSubmit={onNext}
        onGroupSubmitInvalid={focusFirstInvalid}
      >
        {(group) => (
          <form
            id="receiving-details-step"
            noValidate
            className="space-y-8"
            onSubmit={submitWith(() => group.handleSubmit())}
          >
            <FieldGroup className="@container/field-group min-w-0 gap-10">
              <FieldSet>
                <FieldLegend className="font-heading text-base font-semibold">
                  Receiving details
                </FieldLegend>
                <FieldDescription>
                  Select the trading ledger, variety, shed destination, and date.
                </FieldDescription>
                <FieldGroup className="mt-5 grid grid-cols-1 gap-6">
                  <form.Field
                    name="receivingDetails.manualParchiNumber"
                    validators={{ onChange: detailsSchema.shape.manualParchiNumber }}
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
                    name="receivingDetails.tradingLedgerId"
                    validators={{ onChange: detailsSchema.shape.tradingLedgerId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="receiving-ledger">Trading ledger</FieldLabel>
                          <SearchableOptionCombobox
                            id="receiving-ledger"
                            name={field.name}
                            value={field.state.value}
                            onValueChange={field.handleChange}
                            onBlur={field.handleBlur}
                            isInvalid={isInvalid}
                            placeholder="Search trading ledgers…"
                            emptyMessage="No trading ledgers found."
                            options={ledgerOptions}
                            sortedOptions={sortedLedgers}
                            search={ledgerSearch}
                            setSearch={setLedgerSearch}
                            open={ledgerComboboxOpen}
                            setOpen={setLedgerComboboxOpen}
                          />
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  {showCommoditySelect ? (
                    <form.Field
                      name="receivingDetails.commodityId"
                      validators={{ onChange: detailsSchema.shape.commodityId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="receiving-commodity">Commodity</FieldLabel>
                            <SearchableOptionCombobox
                              id="receiving-commodity"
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
                    name="receivingDetails.varietyId"
                    validators={{ onChange: detailsSchema.shape.varietyId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="receiving-variety">Variety</FieldLabel>
                          <SearchableOptionCombobox
                            id="receiving-variety"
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
                    name="receivingDetails.shedOptionId"
                    validators={{ onChange: detailsSchema.shape.shedOptionId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="receiving-shed">Shed</FieldLabel>
                          <SearchableOptionCombobox
                            id="receiving-shed"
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
                    name="receivingDetails.date"
                    validators={{ onChange: detailsSchema.shape.date }}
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
                enableWeightTracking={false}
                namePrefix="receivingDetails"
              />

              <FieldSet>
                <FieldLegend className="font-heading text-base font-semibold">
                  Additional notes
                </FieldLegend>
                <FieldGroup className="mt-5">
                  <form.Field
                    name="receivingDetails.remarks"
                    validators={{ onChange: detailsSchema.shape.remarks }}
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
    )
  },
})
