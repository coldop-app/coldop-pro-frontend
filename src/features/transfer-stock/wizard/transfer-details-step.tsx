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
import type { OutgoingUiIncomingPass } from '@/features/outgoing/types'
import {
  filterIncomingPassesForOutgoing,
  inferCommodityOptionsFromPasses,
  inferStockFilterOptionsFromPasses,
  outgoingPassesToStorageGatePasses,
} from '@/features/outgoing/utils/map-incoming-to-outgoing-passes'
import { TransferGatePassesSection } from '@/features/transfer-stock/forms/transfer-gate-passes-section'
import {
  createTransferFormBaseSchema,
  createTransferFormSchema,
  getAllocationsErrorMessage,
  type TransferFormSchemaConfig,
} from '@/features/transfer-stock/schemas/transfer-form-schema'
import type { StorageGatePass } from '@/features/transfer-stock/types/storage-gate-pass'
import { availableByAllocationKeyFromPasses } from '@/features/transfer-stock/utils/gate-pass-matrix-utils'
import { transferWizardFormOptions } from '@/features/transfer-stock/wizard/options'
import { withForm } from '@/lib/form/form'
import { useSessionStore } from '@/stores/session-store'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

export const TransferDetailsStep = withForm({
  ...transferWizardFormOptions,
  props: {
    onNext: () => {},
    farmerOptions: [] as ComboboxOption[],
    onSchemaConfigChange: (_config: TransferFormSchemaConfig) => {},
    onPassesChange: (
      _visiblePasses: OutgoingUiIncomingPass[],
      _storagePasses: StorageGatePass[],
      _commodityOptions: ComboboxOption[],
      _stockFilterOptions: ComboboxOption[],
    ) => {},
  },
  render: function TransferDetailsStepRender({
    form,
    onNext,
    farmerOptions,
    onSchemaConfigChange,
    onPassesChange,
  }) {
    const organizationId = useSessionStore((state) => state.activeOrganizationId)
    const [allocationsError, setAllocationsError] = useState<string | null>(null)
    const [fromFarmerSearch, setFromFarmerSearch] = useState('')
    const [fromFarmerComboboxOpen, setFromFarmerComboboxOpen] = useState(false)
    const [toFarmerSearch, setToFarmerSearch] = useState('')
    const [toFarmerComboboxOpen, setToFarmerComboboxOpen] = useState(false)
    const [commoditySearch, setCommoditySearch] = useState('')
    const [commodityComboboxOpen, setCommodityComboboxOpen] = useState(false)
    const [stockFilterSearch, setStockFilterSearch] = useState('')
    const [stockFilterComboboxOpen, setStockFilterComboboxOpen] = useState(false)

    const fromFarmerAccountId = form.state.values.transferDetails.fromFarmerAccountId
    const toFarmerAccountId = form.state.values.transferDetails.toFarmerAccountId
    const commodityId = form.state.values.transferDetails.commodityId
    const stockFilterOptionId = form.state.values.transferDetails.stockFilterOptionId

    const incomingPassesQuery = useIncomingGatePasses(
      fromFarmerAccountId ? organizationId : null,
      { farmerAccountId: fromFarmerAccountId || undefined },
    )
    const {
      data: incomingPassesData,
      isFetching: isFetchingIncomingPasses,
      isError: isIncomingPassesError,
      error: incomingPassesError,
      hasNextPage,
      isFetchingNextPage,
      fetchNextPage,
    } = incomingPassesQuery

    useEffect(() => {
      if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
    }, [hasNextPage, isFetchingNextPage, fetchNextPage])

    const incomingGatePasses = useMemo(
      () => incomingPassesData?.pages.flatMap((page) => page.items) ?? [],
      [incomingPassesData],
    )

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
      if (!fromFarmerAccountId || !commodityId) return []
      return filterIncomingPassesForOutgoing(incomingGatePasses, {
        farmerAccountId: fromFarmerAccountId,
        commodityId,
        stockFilterOptionId,
      })
    }, [incomingGatePasses, fromFarmerAccountId, commodityId, stockFilterOptionId])

    const storagePasses = useMemo(
      () => outgoingPassesToStorageGatePasses(visiblePasses, fromFarmerAccountId),
      [visiblePasses, fromFarmerAccountId],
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
      () => createTransferFormBaseSchema({ requireStockFilter: showStockFilter }),
      [showStockFilter],
    )

    const sortedFromFarmers = useMemo(
      () => filterAndSortOptions(fromFarmerSearch, farmerOptions),
      [fromFarmerSearch, farmerOptions],
    )
    const toFarmerOptions = useMemo(
      () => farmerOptions.filter((option) => option.id !== fromFarmerAccountId),
      [farmerOptions, fromFarmerAccountId],
    )
    const sortedToFarmers = useMemo(
      () => filterAndSortOptions(toFarmerSearch, toFarmerOptions),
      [toFarmerSearch, toFarmerOptions],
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
      if (!fromFarmerAccountId) return
      if (commodityOptions.length !== 1) return
      const onlyId = commodityOptions[0]?.id
      if (!onlyId || commodityId === onlyId) return
      form.setFieldValue('transferDetails.commodityId', onlyId)
    }, [commodityOptions, commodityId, fromFarmerAccountId, form])

    useEffect(() => {
      if (!toFarmerAccountId || toFarmerAccountId !== fromFarmerAccountId) return
      form.setFieldValue('transferDetails.toFarmerAccountId', '')
    }, [fromFarmerAccountId, toFarmerAccountId, form])

    const clearAllocations = useCallback(() => {
      form.setFieldValue('transferDetails.allocations', {})
      setAllocationsError(null)
    }, [form])

    const handleFromFarmerChange = useCallback(
      (nextFromFarmerAccountId: string) => {
        form.setFieldValue('transferDetails.fromFarmerAccountId', nextFromFarmerAccountId)
        form.setFieldValue('transferDetails.commodityId', '')
        form.setFieldValue('transferDetails.stockFilterOptionId', '')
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
        form.setFieldValue('transferDetails.commodityId', nextCommodityId)
        form.setFieldValue('transferDetails.stockFilterOptionId', '')
        clearAllocations()
        setStockFilterSearch('')
        setStockFilterComboboxOpen(false)
      },
      [clearAllocations, form],
    )

    const handleStockFilterChange = useCallback(
      (nextStockFilterOptionId: string) => {
        form.setFieldValue('transferDetails.stockFilterOptionId', nextStockFilterOptionId)
        clearAllocations()
      },
      [clearAllocations, form],
    )

    const handleGroupSubmit = useCallback(() => {
      const result = createTransferFormSchema(liveSchemaConfig).safeParse(
        form.state.values.transferDetails,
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
        name="transferDetails"
        validators={{
          onDynamic: zodGroupValidator(
            createTransferFormBaseSchema({ requireStockFilter: showStockFilter }),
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
            id="transfer-details-step"
            noValidate
            className="space-y-8"
            onSubmit={submitWith(() => group.handleSubmit())}
          >
            <FieldGroup className="@container/field-group min-w-0 gap-10">
              <FieldSet>
                <FieldLegend className="font-heading text-base font-semibold">
                  Transfer details
                </FieldLegend>
                <FieldDescription>
                  Move stock from one farmer account to another. No rent or labour is posted.
                </FieldDescription>
                <FieldGroup className="mt-5 grid grid-cols-1 gap-6">
                  <form.Field
                    name="transferDetails.fromFarmerAccountId"
                    validators={{ onChange: baseSchema.shape.fromFarmerAccountId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="transfer-wizard-from-farmer">From farmer</FieldLabel>
                          <SearchableOptionCombobox
                            id="transfer-wizard-from-farmer"
                            name={field.name}
                            value={field.state.value}
                            onValueChange={(value) => {
                              field.handleChange(value)
                              handleFromFarmerChange(value)
                            }}
                            onBlur={field.handleBlur}
                            isInvalid={isInvalid}
                            placeholder="Search farmers…"
                            emptyMessage="No farmers found."
                            options={farmerOptions}
                            sortedOptions={sortedFromFarmers}
                            search={fromFarmerSearch}
                            setSearch={setFromFarmerSearch}
                            open={fromFarmerComboboxOpen}
                            setOpen={setFromFarmerComboboxOpen}
                          />
                          <FieldDescription>
                            Farmer account whose stock will be transferred out.
                          </FieldDescription>
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  <form.Field
                    name="transferDetails.toFarmerAccountId"
                    validators={{ onChange: baseSchema.shape.toFarmerAccountId }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta)
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="transfer-wizard-to-farmer">To farmer</FieldLabel>
                          <SearchableOptionCombobox
                            id="transfer-wizard-to-farmer"
                            name={field.name}
                            value={field.state.value}
                            onValueChange={(value) => field.handleChange(value)}
                            onBlur={field.handleBlur}
                            isInvalid={isInvalid}
                            placeholder="Search farmers…"
                            emptyMessage="No farmers found."
                            options={toFarmerOptions}
                            sortedOptions={sortedToFarmers}
                            search={toFarmerSearch}
                            setSearch={setToFarmerSearch}
                            open={toFarmerComboboxOpen}
                            setOpen={setToFarmerComboboxOpen}
                          />
                          <FieldDescription>
                            Farmer account that will receive the stock.
                          </FieldDescription>
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  {showStockFilter ? (
                    <form.Field
                      name="transferDetails.stockFilterOptionId"
                      validators={{ onChange: baseSchema.shape.stockFilterOptionId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="transfer-wizard-stock-filter">
                              Stock filter
                            </FieldLabel>
                            <SearchableOptionCombobox
                              id="transfer-wizard-stock-filter"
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
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )
                      }}
                    </form.Field>
                  ) : null}

                  {showCommoditySelect ? (
                    <form.Field
                      name="transferDetails.commodityId"
                      validators={{ onChange: baseSchema.shape.commodityId }}
                    >
                      {(field) => {
                        const isInvalid = isFieldInvalid(field.state.meta)
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor="transfer-wizard-commodity">Commodity</FieldLabel>
                            <SearchableOptionCombobox
                              id="transfer-wizard-commodity"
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
                    name="transferDetails.date"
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
                </FieldGroup>
              </FieldSet>

              <form.Subscribe
                selector={(state) => ({
                  fromFarmerAccountId: state.values.transferDetails.fromFarmerAccountId,
                  commodityId: state.values.transferDetails.commodityId,
                  stockFilterOptionId: state.values.transferDetails.stockFilterOptionId,
                  allocations: state.values.transferDetails.allocations,
                })}
              >
                {({
                  fromFarmerAccountId: selectedFromFarmer,
                  commodityId: selectedCommodity,
                  stockFilterOptionId: selectedStockFilter,
                  allocations,
                }) => {
                  const stockFilterLabel = selectedStockFilter
                    ? resolveLabel(stockFilterOptions, selectedStockFilter)
                    : undefined
                  const farmerReady = Boolean(selectedFromFarmer)
                  const commodityReady = Boolean(selectedCommodity)

                  return (
                    <FieldSet className="min-w-0">
                      <FieldLegend className="font-heading text-base font-semibold">
                        Incoming gate passes
                      </FieldLegend>
                      <FieldDescription>
                        Select vouchers and quantities to transfer from the from farmer.
                      </FieldDescription>
                      {allocationsError ? (
                        <p className="text-destructive mt-3 text-sm" role="alert">
                          {allocationsError}
                        </p>
                      ) : null}
                      <div className="mt-5 min-w-0">
                        {!farmerReady ? (
                          <EmptyCard
                            title="Select a from farmer"
                            description="Choose the source farmer above to load their incoming gate passes."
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
                            fromFarmerStorageLinkId={selectedFromFarmer}
                            passesOverride={storagePasses}
                            allocations={allocations}
                            onAllocationsChange={(next) =>
                              form.setFieldValue('transferDetails.allocations', next)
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
                name="transferDetails.remarks"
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
