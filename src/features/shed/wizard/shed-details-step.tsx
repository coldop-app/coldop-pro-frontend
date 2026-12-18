import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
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
import { resolveLabel } from '@/features/incoming/utils/incoming-preferences'
import { useIncomingGatePasses } from '@/features/incoming/hooks/use-incoming-gate-passes'
import {
  createShedFormBaseSchema,
  createShedFormSchema,
  getAllocationsErrorMessage,
  type ShedFormSchemaConfig,
} from '@/features/shed/schemas/shed-form-schema'
import type { ShedUiIncomingPass } from '@/features/shed/types'
import {
  filterIncomingPassesForShed,
  inferCommodityOptionsFromPasses,
  inferStockFilterOptionsFromPasses,
  lotAllocationsToMatrixKeys,
  matrixKeysToLotAllocations,
  restoreShedEditStockOnIncoming,
  shedPassesToStorageGatePasses,
  availableByLotIdFromPasses,
  varietyByLotIdFromPasses,
} from '@/features/shed/utils/map-incoming-to-shed-passes'
import { shedWizardFormOptions } from '@/features/shed/wizard/options'
import { TransferGatePassesSection } from '@/features/transfer-stock/forms/transfer-gate-passes-section'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

export const ShedDetailsStep = withForm({
  ...shedWizardFormOptions,
  props: {
    onNext: () => {},
    farmerOptions: [] as ComboboxOption[],
    shedOptions: [] as ComboboxOption[],
    /** Edit mode locks the farmer and restores stock already on this SGP. */
    farmerLocked: false,
    restoreByLotId: {} as Record<string, number>,
    /** Prefill the single-required variety filter (edit mode). */
    initialVariety: undefined as string | undefined,
    onSchemaConfigChange: (_config: ShedFormSchemaConfig) => {},
    onPassesChange: (
      _visiblePasses: ShedUiIncomingPass[],
      _storagePasses: StorageGatePass[],
      _commodityOptions: ComboboxOption[],
      _stockFilterOptions: ComboboxOption[],
    ) => {},
  },
  render: function ShedDetailsStepRender({
    form,
    onNext,
    farmerOptions,
    shedOptions,
    farmerLocked,
    restoreByLotId,
    initialVariety,
    onSchemaConfigChange,
    onPassesChange,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const [allocationsError, setAllocationsError] = useState<string | null>(null)
    const [farmerSearch, setFarmerSearch] = useState('')
    const [farmerComboboxOpen, setFarmerComboboxOpen] = useState(false)
    const [commoditySearch, setCommoditySearch] = useState('')
    const [commodityComboboxOpen, setCommodityComboboxOpen] = useState(false)
    const [stockFilterSearch, setStockFilterSearch] = useState('')
    const [stockFilterComboboxOpen, setStockFilterComboboxOpen] = useState(false)
    const [shedSearch, setShedSearch] = useState('')
    const [shedComboboxOpen, setShedComboboxOpen] = useState(false)

    const farmerAccountId = form.state.values.shedDetails.farmerAccountId
    const commodityId = form.state.values.shedDetails.commodityId
    const stockFilterOptionId = form.state.values.shedDetails.stockFilterOptionId

    const incomingQuery = useIncomingGatePasses(
      organizationId && farmerAccountId ? organizationId : null,
      {
        farmerAccountId: farmerAccountId || undefined,
        status: 'posted',
        limit: 200,
      },
    )

    // Pull remaining pages when the farmer has more than one page of posted stock.
    useEffect(() => {
      if (!incomingQuery.hasNextPage || incomingQuery.isFetchingNextPage) return
      void incomingQuery.fetchNextPage()
    }, [
      incomingQuery.hasNextPage,
      incomingQuery.isFetchingNextPage,
      incomingQuery.fetchNextPage,
    ])

    const incomingGatePasses = useMemo(() => {
      const raw = incomingQuery.data?.pages.flatMap((page) => page.items) ?? []
      return restoreShedEditStockOnIncoming(raw, restoreByLotId)
    }, [incomingQuery.data, restoreByLotId])

    const commodityOptions = useMemo(
      () => inferCommodityOptionsFromPasses(incomingGatePasses),
      [incomingGatePasses],
    )
    const stockFilterOptions = useMemo(
      () => inferStockFilterOptionsFromPasses(incomingGatePasses),
      [incomingGatePasses],
    )
    const showStockFilter = stockFilterOptions.length > 0
    const showCommoditySelect = commodityOptions.length > 1

    const visiblePasses = useMemo(() => {
      if (!farmerAccountId || !commodityId) return []
      return filterIncomingPassesForShed(incomingGatePasses, {
        farmerAccountId,
        commodityId,
        stockFilterOptionId,
      })
    }, [incomingGatePasses, farmerAccountId, commodityId, stockFilterOptionId])

    const storagePasses = useMemo(
      () => shedPassesToStorageGatePasses(visiblePasses, farmerAccountId),
      [visiblePasses, farmerAccountId],
    )

    const availableByAllocationKey = useMemo(
      () => availableByLotIdFromPasses(visiblePasses),
      [visiblePasses],
    )
    const varietyByLotId = useMemo(
      () => varietyByLotIdFromPasses(visiblePasses),
      [visiblePasses],
    )

    const liveSchemaConfig = useMemo(
      () => ({
        requireStockFilter: showStockFilter,
        availableByAllocationKey,
        varietyByLotId,
      }),
      [showStockFilter, availableByAllocationKey, varietyByLotId],
    )

    useEffect(() => {
      onSchemaConfigChange(liveSchemaConfig)
    }, [liveSchemaConfig, onSchemaConfigChange])

    useEffect(() => {
      onPassesChange(visiblePasses, storagePasses, commodityOptions, stockFilterOptions)
    }, [
      commodityOptions,
      onPassesChange,
      stockFilterOptions,
      storagePasses,
      visiblePasses,
    ])

    const baseSchema = useMemo(
      () => createShedFormBaseSchema({ requireStockFilter: showStockFilter }),
      [showStockFilter],
    )

    const sortedFarmers = useMemo(
      () => filterAndSortOptions(farmerSearch, farmerOptions),
      [farmerSearch, farmerOptions],
    )
    const sortedCommodities = useMemo(
      () => filterAndSortOptions(commoditySearch, commodityOptions),
      [commoditySearch, commodityOptions],
    )
    const sortedStockFilters = useMemo(
      () => filterAndSortOptions(stockFilterSearch, stockFilterOptions),
      [stockFilterSearch, stockFilterOptions],
    )
    const sortedSheds = useMemo(
      () => filterAndSortOptions(shedSearch, shedOptions),
      [shedSearch, shedOptions],
    )

    useEffect(() => {
      if (!farmerAccountId) return
      if (commodityOptions.length !== 1) return
      const onlyId = commodityOptions[0]?.id
      if (!onlyId || commodityId === onlyId) return
      form.setFieldValue('shedDetails.commodityId', onlyId)
    }, [commodityOptions, commodityId, farmerAccountId, form])

    const clearAllocations = useCallback(() => {
      form.setFieldValue('shedDetails.allocations', {})
      setAllocationsError(null)
    }, [form])

    const handleFarmerChange = useCallback(
      (nextFarmerAccountId: string) => {
        form.setFieldValue('shedDetails.farmerAccountId', nextFarmerAccountId)
        form.setFieldValue('shedDetails.commodityId', '')
        form.setFieldValue('shedDetails.stockFilterOptionId', '')
        clearAllocations()
        setCommoditySearch('')
        setCommodityComboboxOpen(false)
        setStockFilterSearch('')
        setStockFilterComboboxOpen(false)
      },
      [clearAllocations, form],
    )

    const handleCommodityChange = useCallback(
      (nextCommodityId: string) => {
        form.setFieldValue('shedDetails.commodityId', nextCommodityId)
        form.setFieldValue('shedDetails.stockFilterOptionId', '')
        clearAllocations()
        setStockFilterSearch('')
        setStockFilterComboboxOpen(false)
      },
      [clearAllocations, form],
    )

    const handleStockFilterChange = useCallback(
      (nextStockFilterOptionId: string) => {
        form.setFieldValue('shedDetails.stockFilterOptionId', nextStockFilterOptionId)
        clearAllocations()
      },
      [clearAllocations, form],
    )

    const handleGroupSubmit = useCallback(() => {
      const result = createShedFormSchema(liveSchemaConfig).safeParse(form.state.values.shedDetails)
      if (!result.success) {
        setAllocationsError(getAllocationsErrorMessage(result.error))
        focusFirstInvalid()
        return
      }
      setAllocationsError(null)
      onNext()
    }, [form, liveSchemaConfig, onNext])

    const isFetchingIncomingPasses =
      incomingQuery.isFetching || incomingQuery.isFetchingNextPage
    const isIncomingPassesError = incomingQuery.isError
    const incomingPassesError = incomingQuery.error

    return (
      <form.FormGroup
        name="shedDetails"
        validators={{
          onDynamic: zodGroupValidator(
            createShedFormBaseSchema({ requireStockFilter: showStockFilter }),
          ),
        }}
        onGroupSubmit={handleGroupSubmit}
        onGroupSubmitInvalid={() => {
          setAllocationsError(null)
          focusFirstInvalid()
        }}
      >
        {(group) => (
          <form
            id="shed-details-step"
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
                  Select the farmer account, shed destination, and date.
                </FieldDescription>
                <FieldGroup className="mt-5 grid grid-cols-1 gap-6">
                  <form.Field
                    name="shedDetails.farmerAccountId"
                    validators={{ onChange: baseSchema.shape.farmerAccountId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      const selectedFarmerLabel =
                        farmerOptions.find((option) => option.id === field.state.value)?.label ??
                        field.state.value

                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="shed-wizard-farmer">Farmer</FieldLabel>
                          {farmerLocked ? (
                            <Input
                              id="shed-wizard-farmer"
                              value={selectedFarmerLabel}
                              readOnly
                              tabIndex={-1}
                              className="pointer-events-none bg-muted/60 text-muted-foreground"
                            />
                          ) : (
                            <SearchableOptionCombobox
                              id="shed-wizard-farmer"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={(value) => {
                                field.handleChange(value)
                                handleFarmerChange(value)
                              }}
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
                          )}
                          <FieldDescription>
                            {farmerLocked
                              ? 'Farmer account cannot be changed on an existing shed pass.'
                              : 'Farmer account stock is moving onto the shed.'}
                          </FieldDescription>
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  {showStockFilter ? (
                    <form.Field
                      name="shedDetails.stockFilterOptionId"
                      validators={{ onChange: baseSchema.shape.stockFilterOptionId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="shed-wizard-stock-filter">Stock filter</FieldLabel>
                            <SearchableOptionCombobox
                              id="shed-wizard-stock-filter"
                              name={field.name}
                              value={field.state.value}
                              onValueChange={(value) => {
                                field.handleChange(value)
                                handleStockFilterChange(value)
                              }}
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
                            <FieldDescription>
                              From this farmer&apos;s incoming stock. Narrows the gate passes below.
                            </FieldDescription>
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>
                  ) : null}

                  {showCommoditySelect ? (
                    <form.Field
                      name="shedDetails.commodityId"
                      validators={{ onChange: baseSchema.shape.commodityId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="shed-wizard-commodity">Commodity</FieldLabel>
                            <SearchableOptionCombobox
                              id="shed-wizard-commodity"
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
                            <FieldDescription>
                              Commodities present on this farmer&apos;s posted incoming stock.
                            </FieldDescription>
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>
                  ) : null}

                  <form.Field
                    name="shedDetails.shedOptionId"
                    validators={{ onChange: baseSchema.shape.shedOptionId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="shed-wizard-option">Shed</FieldLabel>
                          <SearchableOptionCombobox
                            id="shed-wizard-option"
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
                            Named shed floor this pass lands bags into.
                          </FieldDescription>
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  <form.Field
                    name="shedDetails.date"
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

                  <form.Field
                    name="shedDetails.manualParchiNumber"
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
                </FieldGroup>
              </FieldSet>

              <form.Subscribe
                selector={(state) => ({
                  farmerAccountId: state.values.shedDetails.farmerAccountId,
                  commodityId: state.values.shedDetails.commodityId,
                  stockFilterOptionId: state.values.shedDetails.stockFilterOptionId,
                  allocations: state.values.shedDetails.allocations,
                })}
              >
                {({
                  farmerAccountId: selectedFarmer,
                  commodityId: selectedCommodity,
                  stockFilterOptionId: selectedStockFilter,
                  allocations,
                }) => {
                  const stockFilterLabel = selectedStockFilter
                    ? resolveLabel(stockFilterOptions, selectedStockFilter)
                    : undefined
                  const farmerReady = Boolean(selectedFarmer)
                  const commodityReady = Boolean(selectedCommodity)
                  const matrixAllocations = lotAllocationsToMatrixKeys(allocations, storagePasses)

                  return (
                    <FieldSet className="min-w-0">
                      <FieldLegend className="font-heading text-base font-semibold">
                        Incoming gate pass
                      </FieldLegend>
                      <FieldDescription>
                        Select vouchers and quantities to move onto the shed floor. One variety
                        only.
                      </FieldDescription>
                      {allocationsError ? (
                        <p className="text-destructive mt-3 text-sm" role="alert">
                          {allocationsError}
                        </p>
                      ) : null}
                      <div className="mt-5 min-w-0">
                        {!farmerReady ? (
                          <Card size="sm" className="ring-border/60 py-0">
                            <CardContent className="px-0 py-0">
                              <Empty className="border-0 py-10">
                                <EmptyHeader>
                                  <EmptyTitle>Select a farmer</EmptyTitle>
                                  <EmptyDescription>
                                    Choose a farmer above to load their incoming gate passes.
                                  </EmptyDescription>
                                </EmptyHeader>
                              </Empty>
                            </CardContent>
                          </Card>
                        ) : isIncomingPassesError ? (
                          <Card size="sm" className="ring-border/60 py-0">
                            <CardContent className="px-0 py-0">
                              <Empty className="border-0 py-10">
                                <EmptyHeader>
                                  <EmptyTitle>Could not load gate passes</EmptyTitle>
                                  <EmptyDescription>
                                    {incomingPassesError instanceof Error
                                      ? incomingPassesError.message
                                      : 'Try again in a moment.'}
                                  </EmptyDescription>
                                </EmptyHeader>
                              </Empty>
                            </CardContent>
                          </Card>
                        ) : isFetchingIncomingPasses && incomingGatePasses.length === 0 ? (
                          <Card size="sm" className="ring-border/60 py-0">
                            <CardContent className="px-0 py-0">
                              <Empty className="border-0 py-10">
                                <EmptyHeader>
                                  <EmptyTitle>Loading gate passes…</EmptyTitle>
                                  <EmptyDescription>
                                    Fetching this farmer&apos;s incoming stock.
                                  </EmptyDescription>
                                </EmptyHeader>
                              </Empty>
                            </CardContent>
                          </Card>
                        ) : !commodityReady || storagePasses.length === 0 ? (
                          <Card size="sm" className="ring-border/60 py-0">
                            <CardContent className="px-0 py-0">
                              <Empty className="border-0 py-10">
                                <EmptyHeader>
                                  <EmptyTitle>No gate passes to show</EmptyTitle>
                                  <EmptyDescription>
                                    {!commodityReady
                                      ? 'Choose a commodity above to view incoming gate passes.'
                                      : 'This farmer has no posted incoming gate passes with available bags.'}
                                  </EmptyDescription>
                                </EmptyHeader>
                              </Empty>
                            </CardContent>
                          </Card>
                        ) : (
                          <TransferGatePassesSection
                            fromFarmerStorageLinkId={selectedFarmer}
                            passesOverride={storagePasses}
                            allocations={matrixAllocations}
                            onAllocationsChange={(next) =>
                              form.setFieldValue(
                                'shedDetails.allocations',
                                matrixKeysToLotAllocations(next, storagePasses),
                              )
                            }
                            varietyFilterMode="single-required"
                            initialVariety={initialVariety}
                            stockFilter={stockFilterLabel ?? ''}
                            passesLoading={isFetchingIncomingPasses}
                          />
                        )}
                      </div>
                    </FieldSet>
                  )
                }}
              </form.Subscribe>

              <form.Field
                name="shedDetails.remarks"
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
