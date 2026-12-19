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
  createOutgoingFormBaseSchema,
  createOutgoingFormSchema,
  getAllocationsErrorMessage,
  type OutgoingFormSchemaConfig,
} from '@/features/outgoing/schemas/outgoing-form-schema'
import type { OutgoingUiIncomingPass } from '@/features/outgoing/types'
import {
  filterIncomingPassesForOutgoing,
  inferCommodityOptionsFromPasses,
  inferStockFilterOptionsFromPasses,
  outgoingPassesToStorageGatePasses,
  restoreOutgoingEditStockOnIncoming,
} from '@/features/outgoing/utils/map-incoming-to-outgoing-passes'
import { outgoingWizardFormOptions } from '@/features/outgoing/wizard/options'
import { TransferGatePassesSection } from '@/features/transfer-stock/forms/transfer-gate-passes-section'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { availableByAllocationKeyFromPasses } from '@/features/transfer-stock/utils/gate-pass-matrix-utils'
import { normalizeUppercase, TRUCK_NUMBER_MAX_LENGTH } from '@/lib/form-utils'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

export const OutgoingDetailsStep = withForm({
  ...outgoingWizardFormOptions,
  props: {
    onNext: () => {},
    farmerOptions: [] as ComboboxOption[],
    /** Edit mode locks the farmer and restores stock already on this OGP. */
    farmerLocked: false,
    restoreByLotId: {} as Record<string, number>,
    restoreWeightByLotId: {} as Record<string, number>,
    onSchemaConfigChange: (_config: OutgoingFormSchemaConfig) => {},
    onPassesChange: (
      _visiblePasses: OutgoingUiIncomingPass[],
      _storagePasses: StorageGatePass[],
      _commodityOptions: ComboboxOption[],
      _stockFilterOptions: ComboboxOption[],
    ) => {},
  },
  render: function OutgoingDetailsStepRender({
    form,
    onNext,
    farmerOptions,
    farmerLocked,
    restoreByLotId,
    restoreWeightByLotId,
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

    const farmerAccountId = form.state.values.outgoingDetails.farmerAccountId
    const commodityId = form.state.values.outgoingDetails.commodityId
    const stockFilterOptionId = form.state.values.outgoingDetails.stockFilterOptionId

    const incomingPassesQuery = useIncomingGatePasses(farmerAccountId ? organizationId : null, {
      farmerAccountId: farmerAccountId || undefined,
    })
    const {
      data: incomingPassesData,
      isFetching: isFetchingIncomingPasses,
      isError: isIncomingPassesError,
      error: incomingPassesError,
      hasNextPage,
      isFetchingNextPage,
      fetchNextPage,
    } = incomingPassesQuery

    // Stock is allocated across every pass, so pull the remaining pages too.
    useEffect(() => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
    }, [hasNextPage, isFetchingNextPage, fetchNextPage])

    const incomingGatePasses = useMemo(() => {
      const raw = incomingPassesData?.pages.flatMap((page) => page.items) ?? []
      return restoreOutgoingEditStockOnIncoming(raw, restoreByLotId, restoreWeightByLotId)
    }, [incomingPassesData, restoreByLotId, restoreWeightByLotId])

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
      return filterIncomingPassesForOutgoing(incomingGatePasses, {
        farmerAccountId,
        commodityId,
        stockFilterOptionId,
      })
    }, [incomingGatePasses, farmerAccountId, commodityId, stockFilterOptionId])

    const storagePasses = useMemo(
      () => outgoingPassesToStorageGatePasses(visiblePasses, farmerAccountId),
      [visiblePasses, farmerAccountId],
    )

    const availableByAllocationKey = useMemo(
      () => availableByAllocationKeyFromPasses(storagePasses),
      [storagePasses],
    )

    const liveSchemaConfig = useMemo(
      () => ({
        requireStockFilter: showStockFilter,
        availableByAllocationKey,
      }),
      [showStockFilter, availableByAllocationKey],
    )

    useEffect(() => {
      onSchemaConfigChange(liveSchemaConfig)
    }, [liveSchemaConfig, onSchemaConfigChange])

    useEffect(() => {
      onPassesChange(visiblePasses, storagePasses, commodityOptions, stockFilterOptions)
    }, [commodityOptions, onPassesChange, stockFilterOptions, storagePasses, visiblePasses])

    const baseSchema = useMemo(
      () => createOutgoingFormBaseSchema({ requireStockFilter: showStockFilter }),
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

    useEffect(() => {
      if (!farmerAccountId) return
      if (commodityOptions.length !== 1) return
      const onlyId = commodityOptions[0]?.id
      if (!onlyId || commodityId === onlyId) return
      form.setFieldValue('outgoingDetails.commodityId', onlyId)
    }, [commodityOptions, commodityId, farmerAccountId, form])

    const clearAllocations = useCallback(() => {
      form.setFieldValue('outgoingDetails.allocations', {})
      setAllocationsError(null)
    }, [form])

    const handleFarmerChange = useCallback(
      (nextFarmerAccountId: string) => {
        form.setFieldValue('outgoingDetails.farmerAccountId', nextFarmerAccountId)
        form.setFieldValue('outgoingDetails.commodityId', '')
        form.setFieldValue('outgoingDetails.stockFilterOptionId', '')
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
        form.setFieldValue('outgoingDetails.commodityId', nextCommodityId)
        form.setFieldValue('outgoingDetails.stockFilterOptionId', '')
        clearAllocations()
        setStockFilterSearch('')
        setStockFilterComboboxOpen(false)
      },
      [clearAllocations, form],
    )

    const handleStockFilterChange = useCallback(
      (nextStockFilterOptionId: string) => {
        form.setFieldValue('outgoingDetails.stockFilterOptionId', nextStockFilterOptionId)
        clearAllocations()
      },
      [clearAllocations, form],
    )

    const handleGroupSubmit = useCallback(() => {
      const result = createOutgoingFormSchema(liveSchemaConfig).safeParse(
        form.state.values.outgoingDetails,
      )
      if (!result.success) {
        setAllocationsError(getAllocationsErrorMessage(result.error))
        focusFirstInvalid()
        return
      }
      setAllocationsError(null)
      onNext()
    }, [form, liveSchemaConfig, onNext])

    return (
      <form.FormGroup
        name="outgoingDetails"
        validators={{
          // Base fields only here; allocations refined in handleGroupSubmit with live caps.
          onDynamic: zodGroupValidator(
            createOutgoingFormBaseSchema({ requireStockFilter: showStockFilter }),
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
            id="outgoing-details-step"
            noValidate
            className="space-y-8"
            onSubmit={submitWith(() => group.handleSubmit())}
          >
            <FieldGroup className="@container/field-group min-w-0 gap-10">
              <FieldSet>
                <FieldLegend className="font-heading text-base font-semibold">
                  Gate pass details
                </FieldLegend>
                <FieldDescription>
                  Select the farmer account, route, and date for this outgoing gate pass.
                </FieldDescription>
                <FieldGroup className="mt-5 grid grid-cols-1 gap-6">
                  <form.Field
                    name="outgoingDetails.farmerAccountId"
                    validators={{ onChange: baseSchema.shape.farmerAccountId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      const selectedFarmerLabel =
                        farmerOptions.find((option) => option.id === field.state.value)?.label ??
                        field.state.value

                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="outgoing-wizard-farmer">Farmer</FieldLabel>
                          {farmerLocked ? (
                            <Input
                              id="outgoing-wizard-farmer"
                              value={selectedFarmerLabel}
                              readOnly
                              tabIndex={-1}
                              className="pointer-events-none bg-muted/60 text-muted-foreground"
                            />
                          ) : (
                            <SearchableOptionCombobox
                              id="outgoing-wizard-farmer"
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
                              ? 'Farmer account cannot be changed on an existing outgoing pass.'
                              : 'Farmer account whose stock is going out.'}
                          </FieldDescription>
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  {showStockFilter ? (
                    <form.Field
                      name="outgoingDetails.stockFilterOptionId"
                      validators={{ onChange: baseSchema.shape.stockFilterOptionId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="outgoing-wizard-stock-filter">
                              Stock filter
                            </FieldLabel>
                            <SearchableOptionCombobox
                              id="outgoing-wizard-stock-filter"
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
                      name="outgoingDetails.commodityId"
                      validators={{ onChange: baseSchema.shape.commodityId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="outgoing-wizard-commodity">Commodity</FieldLabel>
                            <SearchableOptionCombobox
                              id="outgoing-wizard-commodity"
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
                              Commodities present on this farmer&apos;s incoming stock.
                            </FieldDescription>
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>
                  ) : null}

                  <div className="grid grid-cols-1 gap-6 @md/field-group:grid-cols-2">
                    <form.Field
                      name="outgoingDetails.fromLocation"
                      validators={{ onChange: baseSchema.shape.fromLocation }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="outgoing-wizard-from-location">
                              From location
                            </FieldLabel>
                            <Input
                              id="outgoing-wizard-from-location"
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                              placeholder="e.g. Cold storage, Agra"
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="outgoingDetails.toLocation"
                      validators={{ onChange: baseSchema.shape.toLocation }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="outgoing-wizard-to-location">
                              To location
                            </FieldLabel>
                            <Input
                              id="outgoing-wizard-to-location"
                              name={field.name}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                              placeholder="e.g. Delhi mandi"
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>
                  </div>

                  <form.Field
                    name="outgoingDetails.truckNumber"
                    validators={{ onChange: baseSchema.shape.truckNumber }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid} className="@md/field-group:max-w-sm">
                          <FieldLabel htmlFor="outgoing-wizard-truck-number">
                            Truck number
                          </FieldLabel>
                          <Input
                            id="outgoing-wizard-truck-number"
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
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  <form.Field
                    name="outgoingDetails.date"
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
                            onChange={(date) => field.handleChange(date ? date.toISOString() : '')}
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
                    name="outgoingDetails.manualParchiNumber"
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
                  farmerAccountId: state.values.outgoingDetails.farmerAccountId,
                  commodityId: state.values.outgoingDetails.commodityId,
                  stockFilterOptionId: state.values.outgoingDetails.stockFilterOptionId,
                  allocations: state.values.outgoingDetails.allocations,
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

                  return (
                    <FieldSet className="min-w-0">
                      <FieldLegend className="font-heading text-base font-semibold">
                        Incoming gate pass
                      </FieldLegend>
                      <FieldDescription>
                        Select vouchers and quantities to send out.
                      </FieldDescription>
                      {allocationsError ? (
                        <p className="text-destructive mt-3 text-sm" role="alert">
                          {allocationsError}
                        </p>
                      ) : null}
                      <div className="mt-5 min-w-0">
                        {!farmerReady ? (
                          <EmptyCard
                            title="Select a farmer"
                            description="Choose a farmer above to load their incoming gate passes."
                          />
                        ) : isIncomingPassesError ? (
                          <EmptyCard
                            title="Could not load gate passes"
                            description={
                              incomingPassesError instanceof Error
                                ? incomingPassesError.message
                                : 'Try again in a moment.'
                            }
                          />
                        ) : (isFetchingIncomingPasses || isFetchingNextPage) &&
                          incomingGatePasses.length === 0 ? (
                          <EmptyCard
                            title="Loading gate passes…"
                            description="Fetching this farmer's incoming stock."
                          />
                        ) : !commodityReady || storagePasses.length === 0 ? (
                          <EmptyCard
                            title="No gate passes to show"
                            description={
                              !commodityReady
                                ? 'Choose a commodity above to view incoming gate passes.'
                                : 'This farmer has no incoming gate passes with available bags.'
                            }
                          />
                        ) : (
                          <TransferGatePassesSection
                            fromFarmerStorageLinkId={selectedFarmer}
                            passesOverride={storagePasses}
                            allocations={allocations}
                            onAllocationsChange={(next) =>
                              form.setFieldValue('outgoingDetails.allocations', next)
                            }
                            varietyFilterMode="multi-optional"
                            stockFilter={stockFilterLabel ?? ''}
                            passesLoading={isFetchingIncomingPasses || isFetchingNextPage}
                          />
                        )}
                      </div>
                    </FieldSet>
                  )
                }}
              </form.Subscribe>

              <form.Field
                name="outgoingDetails.remarks"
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

function EmptyCard({ title, description }: { title: string; description: string }) {
  return (
    <Card size="sm" className="ring-border/60 py-0">
      <CardContent className="px-0 py-0">
        <Empty className="border-0 py-10">
          <EmptyHeader>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  )
}
