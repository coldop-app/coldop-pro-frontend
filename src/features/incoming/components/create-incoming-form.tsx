import { useCallback, useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { IncomingQuantitiesSection } from '@/features/incoming/forms/incoming-quantities-section';
import { IncomingSummarySheet } from '@/features/incoming/forms/incoming-summary-sheet';
import { useIncomingForm } from '@/features/incoming/forms/use-incoming-form';
import {
  createDefaultIncomingQuantities,
  createIncomingFormSchema,
} from '@/features/incoming/schemas/incoming-form-schema';
import type { IncomingFormValues } from '@/features/incoming/types';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DatePickerInput } from '@/components/date-picker';
import type { Preferences } from '@/features/auth/types';
import {
  SearchableOptionCombobox,
  filterAndSortOptions,
  type ComboboxOption,
} from '@/components/searchable-option-combobox';
import {
  buildIncomingFormSchemaConfig,
  createQuantitiesForSizes,
  getBagSizesForCommodity,
  getCommodityByName,
  shouldShowCommoditySelect,
  shouldShowCustomMarka,
  shouldShowStockFilter,
  toComboboxOptions,
} from '@/features/incoming/utils/incoming-preferences';
import type { FarmerStorageLink } from '@/features/people/types';
import {
  numericInputProps,
  normalizeUppercase,
  parseOptionalNumber,
  TRUCK_NUMBER_MAX_LENGTH,
} from '@/lib/form-utils';

const GATE_PASS_NO = 1042;
const USER_ID = '64b7f0c2a1d4e5f60718293a';

const MOCK_FARMERS: FarmerStorageLink[] = [
  {
    _id: '64b7f0c2a1d4e5f607182901',
    accountNumber: 14,
    name: 'Harpreet Singh',
    address: 'Jalandhar',
    mobileNumber: '9876543210',
    isActive: true,
    costPerBag: 12,
  },
  {
    _id: '64b7f0c2a1d4e5f607182902',
    accountNumber: 27,
    name: 'Gurmeet Kaur',
    address: 'Ludhiana',
    mobileNumber: '9811122233',
    isActive: true,
    costPerBag: 10,
  },
  {
    _id: '64b7f0c2a1d4e5f607182903',
    accountNumber: 41,
    name: 'Balwinder Ram',
    address: 'Phagwara',
    mobileNumber: '9800011122',
    isActive: true,
    costPerBag: 8,
  },
];

const MOCK_PREFERENCES = {
  _id: '64b7f0c2a1d4e5f607182900',
  commodities: [
    {
      name: 'Potato',
      varieties: ['Kufri Jyoti', 'Kufri Pukhraj', 'Chipsona'],
      sizes: ['Ration', 'Seed', 'Goli', 'Number-8'],
    },
    {
      name: 'Onion',
      varieties: ['Nashik Red', 'Pusa Red'],
      sizes: ['Number-10', 'Number-12'],
    },
  ],
  reportFormat: '',
  showFinances: true,
  labourCost: 0,
  stockFilter: {
    enabled: true,
    options: ['A Grade', 'B Grade', 'Mix'],
  },
  customMarka: true,
  customFields: {},
  createdAt: '',
  updatedAt: '',
} satisfies Preferences;

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid;
}

/**
 * Incoming gate pass form, UI only.
 * TanStack Form still validates and drives the fields.
 * Review → confirm logs the parsed values and does not call the API.
 */
export function CreateIncomingForm() {
  const [todayIso] = useState(() => new Date().toISOString());
  const commodities = MOCK_PREFERENCES.commodities;
  const initialCommodity = 'Potato';
  const initialBagSizes = getBagSizesForCommodity(getCommodityByName(commodities, initialCommodity));

  const [selectedCommodityName, setSelectedCommodityName] = useState(initialCommodity);
  const resolvedCommodityName = selectedCommodityName || initialCommodity;

  const schemaConfig = useMemo(
    () => buildIncomingFormSchemaConfig(MOCK_PREFERENCES, resolvedCommodityName),
    [resolvedCommodityName],
  );
  const formSchema = useMemo(() => createIncomingFormSchema(schemaConfig), [schemaConfig]);

  const createDefaultValues = useMemo(
    (): IncomingFormValues => ({
      gatePassNo: GATE_PASS_NO,
      manualGatePassNumber: undefined,
      farmerIncomingLinkId: '',
      createdBy: USER_ID,
      commodity: initialCommodity,
      variety: '',
      stockFilter: '',
      customMarka: '',
      date: todayIso,
      truckNumber: '',
      quantities: createDefaultIncomingQuantities(initialBagSizes),
      remarks: '',
    }),
    [initialBagSizes, todayIso],
  );

  const form = useIncomingForm({
    schemaConfig,
    defaultValues: createDefaultValues,
    onSubmitConfirmed: async (values) => {
      console.log('Incoming form submit', values);
    },
  });

  const showCommoditySelect = shouldShowCommoditySelect(commodities);
  const showStockFilter = shouldShowStockFilter(MOCK_PREFERENCES.stockFilter);
  const showCustomMarka = shouldShowCustomMarka(MOCK_PREFERENCES.customMarka);

  const selectedCommodity = useMemo(
    () => getCommodityByName(commodities, resolvedCommodityName),
    [commodities, resolvedCommodityName],
  );
  const varietyOptions = useMemo(
    () => toComboboxOptions(selectedCommodity?.varieties ?? []),
    [selectedCommodity],
  );
  const stockFilterOptions = useMemo(
    () => toComboboxOptions(MOCK_PREFERENCES.stockFilter.options),
    [],
  );
  const commodityOptions = useMemo(
    () => toComboboxOptions(commodities.map((commodity) => commodity.name)),
    [commodities],
  );
  const bagSizes = useMemo(() => getBagSizesForCommodity(selectedCommodity), [selectedCommodity]);
  const farmerOptions = useMemo<ComboboxOption[]>(
    () =>
      MOCK_FARMERS.map((link) => ({
        id: link._id,
        label: `${link.name} — Acct #${link.accountNumber}`,
      })),
    [],
  );

  const [farmerSearch, setFarmerSearch] = useState('');
  const [farmerComboboxOpen, setFarmerComboboxOpen] = useState(false);
  const [commoditySearch, setCommoditySearch] = useState('');
  const [commodityComboboxOpen, setCommodityComboboxOpen] = useState(false);
  const [varietySearch, setVarietySearch] = useState('');
  const [varietyComboboxOpen, setVarietyComboboxOpen] = useState(false);
  const [stockFilterSearch, setStockFilterSearch] = useState('');
  const [stockFilterComboboxOpen, setStockFilterComboboxOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const sortedFarmers = useMemo(
    () => filterAndSortOptions(farmerSearch, farmerOptions),
    [farmerSearch, farmerOptions],
  );
  const sortedCommodities = useMemo(
    () => filterAndSortOptions(commoditySearch, commodityOptions),
    [commoditySearch, commodityOptions],
  );
  const sortedVarieties = useMemo(
    () => filterAndSortOptions(varietySearch, varietyOptions),
    [varietySearch, varietyOptions],
  );
  const sortedStockFilters = useMemo(
    () => filterAndSortOptions(stockFilterSearch, stockFilterOptions),
    [stockFilterSearch, stockFilterOptions],
  );

  const resetCropComboboxState = useCallback(() => {
    setCommoditySearch('');
    setCommodityComboboxOpen(false);
    setVarietySearch('');
    setVarietyComboboxOpen(false);
    setStockFilterSearch('');
    setStockFilterComboboxOpen(false);
  }, []);

  const handleCommodityChange = useCallback(
    (commodityName: string) => {
      const commodity = getCommodityByName(commodities, commodityName);
      setSelectedCommodityName(commodityName);
      form.setFieldValue('variety', '');
      form.setFieldValue('stockFilter', '');
      form.setFieldValue('customMarka', '');
      form.setFieldValue('quantities', createQuantitiesForSizes(commodity?.sizes ?? []));
      resetCropComboboxState();
    },
    [commodities, form, resetCropComboboxState],
  );

  const getFarmerLabel = useCallback(
    (farmerIncomingLinkId: string) =>
      farmerOptions.find((option) => option.id === farmerIncomingLinkId)?.label ??
      farmerIncomingLinkId,
    [farmerOptions],
  );

  const getFarmerCostPerBag = useCallback(
    (farmerIncomingLinkId: string) =>
      MOCK_FARMERS.find((link) => link._id === farmerIncomingLinkId)?.costPerBag,
    [],
  );

  const handleOpenReview = useCallback(() => {
    const result = formSchema.safeParse(form.state.values);
    if (!result.success) {
      void form.handleSubmit({ submitAction: 'review' });
      return;
    }
    setReviewOpen(true);
  }, [form, formSchema]);

  const handleConfirmSubmit = useCallback(() => {
    void form.handleSubmit({ submitAction: 'submit' }).then(() => {
      setReviewOpen(false);
    });
  }, [form]);

  const handleReset = useCallback(() => {
    form.reset({
      ...createDefaultValues,
      gatePassNo: GATE_PASS_NO,
      date: new Date().toISOString(),
    });
    setSelectedCommodityName(initialCommodity);
    setFarmerSearch('');
    setFarmerComboboxOpen(false);
    resetCropComboboxState();
  }, [createDefaultValues, form, resetCropComboboxState]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
    <Card className="mx-auto w-full max-w-4xl shadow-sm">
      <CardHeader className="bg-muted/30 border-b px-4 pb-6 sm:px-6">
        <CardTitle className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
          Incoming Gate Pass{' '}
          <span className="text-primary tabular-nums">#{GATE_PASS_NO.toLocaleString('en-IN')}</span>
        </CardTitle>
        <CardDescription>
          Record crop and account details for a new incoming gate pass.
        </CardDescription>
      </CardHeader>

      <form id="create-incoming-form" noValidate onSubmit={(event) => event.preventDefault()}>
        <CardContent className="px-4 pt-6 pb-6 sm:px-6">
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
                  name="manualGatePassNumber"
                  validators={{ onChange: formSchema.shape.manualGatePassNumber }}
                >
                  {(field) => {
                    const isInvalid = isFieldInvalid(field.state.meta);
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>Manual Gate Pass No.</FieldLabel>
                        <Input
                          {...numericInputProps}
                          id={field.name}
                          name={field.name}
                          value={field.state.value ?? ''}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(parseOptionalNumber(event.target.value))
                          }
                          aria-invalid={isInvalid}
                          placeholder="e.g. 1024 (optional)"
                        />
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    );
                  }}
                </form.Field>

                <form.Field name="date" validators={{ onChange: formSchema.shape.date }}>
                  {(field) => {
                    const isInvalid = isFieldInvalid(field.state.meta);
                    return (
                      <Field data-invalid={isInvalid}>
                        <DatePickerInput
                          id={field.name}
                          label="Date"
                          value={field.state.value ? new Date(field.state.value) : undefined}
                          onChange={(date) => field.handleChange(date ? date.toISOString() : '')}
                          onBlur={field.handleBlur}
                          aria-invalid={isInvalid}
                          placeholder="Pick a date"
                        />
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    );
                  }}
                </form.Field>

                <form.Field
                  name="truckNumber"
                  validators={{ onChange: formSchema.shape.truckNumber }}
                >
                  {(field) => {
                    const isInvalid = isFieldInvalid(field.state.meta);
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor="create-incoming-truck-number">Truck number</FieldLabel>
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
                    );
                  }}
                </form.Field>

                <form.Field
                  name="farmerIncomingLinkId"
                  validators={{ onChange: formSchema.shape.farmerIncomingLinkId }}
                >
                  {(field) => {
                    const isInvalid = isFieldInvalid(field.state.meta);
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
                            onClick={() => console.log('Add farmer')}
                            aria-label="Add farmer"
                          >
                            <UserPlus className="size-4 shrink-0" />
                            <span className="hidden sm:inline">Add Farmer</span>
                          </Button>
                        </div>
                        {isInvalid && <FieldError errors={field.state.meta.errors} />}
                      </Field>
                    );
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
                {showCommoditySelect ? (
                  <form.Field
                    name="commodity"
                    validators={{ onChange: formSchema.shape.commodity }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta);
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="create-incoming-commodity">Commodity</FieldLabel>
                          <SearchableOptionCombobox
                            id="create-incoming-commodity"
                            name={field.name}
                            value={field.state.value}
                            onValueChange={(value) => {
                              field.handleChange(value);
                              handleCommodityChange(value);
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
                      );
                    }}
                  </form.Field>
                ) : null}

                <form.Field name="variety" validators={{ onChange: formSchema.shape.variety }}>
                  {(field) => {
                    const isInvalid = isFieldInvalid(field.state.meta);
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
                    );
                  }}
                </form.Field>

                {showStockFilter ? (
                  <form.Field
                    name="stockFilter"
                    validators={{ onChange: formSchema.shape.stockFilter }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta);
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
                      );
                    }}
                  </form.Field>
                ) : null}

                {showCustomMarka ? (
                  <form.Field
                    name="customMarka"
                    validators={{ onChange: formSchema.shape.customMarka }}
                  >
                    {(field) => {
                      const isInvalid = isFieldInvalid(field.state.meta);
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="create-incoming-custom-marka">
                            Custom marka
                          </FieldLabel>
                          <Input
                            id="create-incoming-custom-marka"
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(event) => field.handleChange(event.target.value)}
                            aria-invalid={isInvalid}
                            placeholder="Enter marka identifier"
                          />
                          {isInvalid && <FieldError errors={field.state.meta.errors} />}
                        </Field>
                      );
                    }}
                  </form.Field>
                ) : null}
              </FieldGroup>
            </FieldSet>

            <FieldSeparator />

            <IncomingQuantitiesSection
              form={form}
              bagSizes={bagSizes}
              farmerStorageLinks={MOCK_FARMERS}
            />

            <FieldSeparator />

            <FieldSet>
              <FieldLegend className="font-heading text-base font-semibold">
                Additional Notes
              </FieldLegend>
              <FieldGroup className="mt-4">
                <form.Field name="remarks">
                  {(field) => {
                    const isInvalid = isFieldInvalid(field.state.meta);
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
                    );
                  }}
                </form.Field>
              </FieldGroup>
            </FieldSet>
          </FieldGroup>
        </CardContent>

        <CardFooter className="bg-muted/30 justify-end gap-3 border-t px-4 py-6 sm:px-6">
          <Button variant="outline" type="button" onClick={handleReset}>
            Reset Form
          </Button>
          <form.Subscribe
            selector={(state) => state.isSubmitting}
            children={(isSubmitting) => (
              <Button type="button" disabled={isSubmitting} onClick={handleOpenReview}>
                {isSubmitting ? 'Validating…' : 'Review'}
              </Button>
            )}
          />
        </CardFooter>
      </form>

      <form.Subscribe
        selector={(state) => ({
          values: state.values,
          canSubmit: state.canSubmit,
          isSubmitting: state.isSubmitting,
        })}
        children={({ values, canSubmit, isSubmitting }) => {
          if (!reviewOpen) return null;

          const parsed = formSchema.safeParse(values);

          return (
            <IncomingSummarySheet
              open={reviewOpen}
              onOpenChange={setReviewOpen}
              values={parsed.success ? parsed.data : null}
              farmerLabel={parsed.success ? getFarmerLabel(parsed.data.farmerIncomingLinkId) : ''}
              costPerBag={
                parsed.success ? getFarmerCostPerBag(parsed.data.farmerIncomingLinkId) : undefined
              }
              showCommodity={showCommoditySelect}
              onBack={() => setReviewOpen(false)}
              onSubmit={handleConfirmSubmit}
              canSubmit={canSubmit}
              isSubmitting={isSubmitting}
            />
          );
        }}
      />
    </Card>
    </div>
  );
}
