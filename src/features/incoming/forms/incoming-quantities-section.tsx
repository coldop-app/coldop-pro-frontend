import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Plus, Trash2 } from 'lucide-react';
import * as z from 'zod';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  SearchableOptionCombobox,
  filterAndSortOptions,
  type ComboboxOption,
} from '@/components/searchable-option-combobox';
import {
  BagSizeSelectField,
  FixedBagSizeLabel,
  type BagSizeOption,
} from '@/components/bag-quantity-size-field';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AddPaltaiDialog } from '@/features/incoming/forms/add-paltai-dialog';
import type { IncomingFormApi } from '@/features/incoming/forms/use-incoming-form';
import { useCompleteLocationOrder } from '@/features/incoming/forms/use-complete-location-order';
import {
  applyIncomingPaltaiLocation,
  applyIncomingQuantityLocationToAll,
  createDefaultIncomingQuantities,
  createEmptyIncomingQuantityRow,
  incomingQuantityRowSchema,
  type IncomingQuantityRow,
} from '@/features/incoming/schemas/incoming-quantities-schema';
import {
  buildMarkaLotNumber,
  shouldReplaceLotNumber,
} from '@/features/incoming/utils/marka-lot-number';
import {
  billingAmount,
  billingQuantity,
  lotTotalsFromQuantities,
} from '@/features/incoming/wizard/charge-amount';
import type { FarmerStorageLink, RateUnit } from '@/features/people/types';
import type { ChamberWithFloors } from '@/features/settings/types';
import { formatInr } from '@/features/finances/shared/format-currency';
import { numericInputProps, normalizeUppercase, parseOptionalNumber } from '@/lib/form-utils';

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid;
}

// text-base on mobile (≥16px) prevents iOS Safari zoom-on-focus; sm:text-sm is fine on desktop.
const compactInputClass =
  'h-9 px-1.5 text-base placeholder:text-base sm:px-2 sm:text-sm sm:placeholder:text-sm';

const locationInputClass = `${compactInputClass} text-center uppercase`;

type LocationOptionComboboxProps = {
  id: string;
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur: () => void;
  isInvalid: boolean;
  options: ComboboxOption[];
  placeholder: string;
  popupSearchPlaceholder: string;
  emptyMessage: string;
  disabled?: boolean;
};

/** Compact trigger so chamber/floor values stay visible in narrow quantity columns. */
const locationComboboxTriggerClassName =
  'h-9 min-h-9 justify-center gap-0 px-1 text-center text-base sm:justify-between sm:gap-1.5 sm:px-2 sm:text-left sm:text-sm [&_svg]:hidden sm:[&_svg]:block sm:[&_svg]:size-4';

function LocationOptionCombobox({
  id,
  name,
  value,
  onValueChange,
  onBlur,
  isInvalid,
  options,
  placeholder,
  popupSearchPlaceholder,
  emptyMessage,
  disabled = false,
}: LocationOptionComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const sortedOptions = useMemo(() => filterAndSortOptions(search, options), [search, options]);

  return (
    <SearchableOptionCombobox
      id={id}
      name={name}
      value={value}
      onValueChange={onValueChange}
      onBlur={onBlur}
      isInvalid={isInvalid}
      placeholder={placeholder}
      popupSearchPlaceholder={popupSearchPlaceholder}
      emptyMessage={emptyMessage}
      options={options}
      sortedOptions={sortedOptions}
      search={search}
      setSearch={setSearch}
      open={open}
      setOpen={setOpen}
      triggerClassName={locationComboboxTriggerClassName}
      disabled={disabled}
    />
  );
}

type IncomingQuantitiesSectionProps = {
  form: IncomingFormApi;
  bagSizes: string[];
  bagSizeOptions: BagSizeOption[];
  chambers: ChamberWithFloors[];
  farmerStorageLinks: FarmerStorageLink[];
  enablePaltai?: boolean;
  enableWeightTracking?: boolean;
  /** Disable quantity/structure edits while still allowing location and paltai. */
  lockQuantities?: boolean;
  /** Per-row quantity locks (stock already moved on that lot). */
  quantityLockedRowIds?: ReadonlySet<string>;
  /** When true and markaPrefix is set, auto-fill lotNumber as prefix/qty. */
  customMarkaEnabled?: boolean;
  markaPrefix?: string | null;
};

type QuantitiesBulkActionsProps = {
  form: IncomingFormApi;
  quantities: IncomingQuantityRow[];
  bagSizes: string[];
  onAddRow: () => void;
  lockQuantities?: boolean;
};

function QuantitiesBulkActionsContent({
  form,
  quantities,
  bagSizes,
  onAddRow,
  lockQuantities = false,
}: QuantitiesBulkActionsProps) {
  const { sourceRow, canApplyToAll, resetCompletionOrder } = useCompleteLocationOrder(quantities);

  return (
    <div className="border-border flex flex-wrap gap-3 border-t px-2 py-3 sm:px-3">
      <Button type="button" variant="outline" onClick={onAddRow} disabled={lockQuantities}>
        <Plus className="mr-2 size-4" aria-hidden />
        Add more
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={!canApplyToAll}
        title={canApplyToAll ? undefined : 'Enter chamber, floor, and row in one line to enable'}
        onClick={() => {
          if (!sourceRow) return;
          form.setFieldValue(
            'gatePass.quantities',
            applyIncomingQuantityLocationToAll(quantities, {
              chamber: sourceRow.chamber,
              floor: sourceRow.floor,
              row: sourceRow.row,
            }),
          );
        }}
      >
        <Copy className="mr-2 size-4" aria-hidden />
        Apply to all
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={lockQuantities}
        onClick={() => {
          resetCompletionOrder();
          form.setFieldValue('gatePass.quantities', createDefaultIncomingQuantities(bagSizes));
        }}
      >
        Clear quantities
      </Button>
    </div>
  );
}

function QuantitiesBulkActions({
  form,
  bagSizes,
  onAddRow,
  lockQuantities = false,
}: Omit<QuantitiesBulkActionsProps, 'quantities'>) {
  return (
    <form.Subscribe selector={(state) => state.values.gatePass.quantities}>
      {(quantities) => (
        <QuantitiesBulkActionsContent
          form={form}
          quantities={quantities}
          bagSizes={bagSizes}
          onAddRow={onAddRow}
          lockQuantities={lockQuantities}
        />
      )}
    </form.Subscribe>
  );
}

function chamberOptionsFromLayout(chambers: ChamberWithFloors[]): ComboboxOption[] {
  return chambers
    .filter((group) => group.chamber.active)
    .map((group) => ({
      id: group.chamber.id,
      label: group.chamber.name?.trim() || group.chamber.id,
    }));
}

function floorOptionsForChamber(
  chambers: ChamberWithFloors[],
  chamberId: string,
): ComboboxOption[] {
  if (!chamberId) return [];
  const group = chambers.find((item) => item.chamber.id === chamberId);
  if (!group) return [];
  return group.floors.map((floor) => ({
    id: floor.id,
    label: floor.name?.trim() || floor.id,
  }));
}

export function IncomingQuantitiesSection({
  form,
  bagSizes,
  bagSizeOptions,
  chambers,
  farmerStorageLinks,
  enablePaltai = false,
  enableWeightTracking = false,
  lockQuantities = false,
  quantityLockedRowIds,
  customMarkaEnabled = false,
  markaPrefix = null,
}: IncomingQuantitiesSectionProps) {
  const [paltaiRowIndex, setPaltaiRowIndex] = useState<number | null>(null);
  const lastAutoLotByRowIdRef = useRef<Map<string, string>>(new Map());
  const chamberOptions = useMemo(() => chamberOptionsFromLayout(chambers), [chambers]);
  const sizeLabelById = useMemo(
    () => new Map(bagSizeOptions.map((option) => [option.id, option.label])),
    [bagSizeOptions],
  );
  const isRowQuantityLocked = (rowId: string) =>
    lockQuantities || Boolean(quantityLockedRowIds?.has(rowId));
  const hasAnyQuantityLock = lockQuantities || (quantityLockedRowIds?.size ?? 0) > 0;

  const applyAutoLotForRow = (rowId: string, index: number, qty: number | undefined) => {
    if (!customMarkaEnabled || isRowQuantityLocked(rowId)) return;

    const nextAuto = buildMarkaLotNumber(markaPrefix, qty);
    if (!nextAuto) return;

    const current =
      (form.getFieldValue(`gatePass.quantities[${index}].lotNumber`) as string | undefined) ?? '';
    const lastAuto = lastAutoLotByRowIdRef.current.get(rowId);
    if (!shouldReplaceLotNumber(current, lastAuto)) return;

    lastAutoLotByRowIdRef.current.set(rowId, nextAuto);
    form.setFieldValue(`gatePass.quantities[${index}].lotNumber`, nextAuto);
  };

  // When marka prefix changes (farmer / parchi / next GP), refresh auto lots that were not edited.
  useEffect(() => {
    if (!customMarkaEnabled || lockQuantities) return;

    const rows =
      (form.getFieldValue('gatePass.quantities') as IncomingQuantityRow[] | undefined) ?? [];
    rows.forEach((row, index) => {
      applyAutoLotForRow(row.id, index, row.qty);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when marka inputs change
  }, [customMarkaEnabled, markaPrefix, lockQuantities, quantityLockedRowIds]);

  const allowedSizeSchema = z
    .string()
    .refine((value) => value !== '', 'Select a bag size.')
    .refine(
      (value) => bagSizes.length === 0 || bagSizes.includes(value),
      'Select a valid bag size.',
    );

  // Mobile: existing columns fill the viewport; Lot peeks with light scroll.
  // Desktop: no horizontal scroll — Lot sits in a normal compact column.
  const visibleColumnCount = 5 + (enableWeightTracking ? 1 : 0) + (enablePaltai ? 1 : 0);
  const gridClass =
    visibleColumnCount === 7
      ? 'grid w-full min-w-[calc(100%+4.5rem)] grid-cols-[repeat(7,minmax(0,1fr))_4.5rem] sm:min-w-0 sm:grid-cols-8'
      : visibleColumnCount === 6
        ? 'grid w-full min-w-[calc(100%+4.5rem)] grid-cols-[repeat(6,minmax(0,1fr))_4.5rem] sm:min-w-0 sm:grid-cols-7'
        : 'grid w-full min-w-[calc(100%+4.5rem)] grid-cols-[minmax(0,3fr)_minmax(0,3fr)_minmax(0,2fr)_minmax(0,2fr)_minmax(0,2fr)_4.5rem] sm:min-w-0 sm:grid-cols-[minmax(0,2.4fr)_minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1.8fr)]';
  const sizeColClass = 'min-w-0';
  const qtyColClass = 'min-w-0';
  const weightColClass = 'min-w-0';
  const locationColClass = 'min-w-0';
  const paltaiColClass = 'min-w-0';
  const lotColClass = 'min-w-0';
  const rowShellClass =
    'items-start gap-1 px-2 py-2 sm:gap-1.5 sm:px-2.5 sm:py-2';

  return (
    <FieldSet>
      <FieldLegend className="font-heading text-base font-semibold">Enter Quantities</FieldLegend>
      <FieldDescription>
        Enter bag counts by size and assign chamber, floor, and row for each line. Use Add more for
        another row with the same size but a different location. Use Apply to all to copy the first
        completed location to every row. Rows with zero or empty quantity are ignored on submit.
        {enableWeightTracking ? ' Enter weight for each line with a quantity.' : null}
        {hasAnyQuantityLock
          ? ' Some bag quantities are locked because stock has moved; you can still update location and lot number on those lines.'
          : null}
        {enablePaltai
          ? ' Use Add Paltai to move stock to a new location and keep the previous location in history.'
          : null}
      </FieldDescription>

      <div className="border-border mt-5 overflow-hidden rounded-lg border">
        <form.Field name="gatePass.quantities" mode="array">
          {(field) => {
            const paltaiRow =
              paltaiRowIndex != null ? (field.state.value[paltaiRowIndex] ?? null) : null;

            return (
              <>
                <div className="overflow-x-auto sm:overflow-x-visible">
                  <div
                    className={`border-border bg-muted/50 border-b ${rowShellClass} ${gridClass}`}
                  >
                    <div
                      className={`text-muted-foreground ${sizeColClass} text-xs font-medium sm:text-sm`}
                    >
                      Size
                    </div>
                    <div
                      className={`text-muted-foreground ${qtyColClass} text-xs font-medium sm:text-sm`}
                    >
                      Qty
                    </div>
                    {enableWeightTracking ? (
                      <div
                        className={`text-muted-foreground ${weightColClass} text-xs font-medium sm:text-sm`}
                      >
                        <span className="sm:hidden">Wt</span>
                        <span className="hidden sm:inline">Weight</span>
                      </div>
                    ) : null}
                    <div
                      className={`text-muted-foreground ${locationColClass} text-center text-xs font-medium sm:text-left sm:text-sm`}
                    >
                      <span className="sm:hidden">Ch</span>
                      <span className="hidden sm:inline">Chamber</span>
                    </div>
                    <div
                      className={`text-muted-foreground ${locationColClass} text-center text-xs font-medium sm:text-left sm:text-sm`}
                    >
                      <span className="sm:hidden">Fl</span>
                      <span className="hidden sm:inline">Floor</span>
                    </div>
                    <div
                      className={`text-muted-foreground ${locationColClass} text-center text-xs font-medium sm:text-left sm:text-sm`}
                    >
                      <span className="sm:hidden">R</span>
                      <span className="hidden sm:inline">Row</span>
                    </div>
                    {enablePaltai ? (
                      <div
                        className={`text-muted-foreground ${paltaiColClass} text-center text-xs font-medium sm:text-left sm:text-sm`}
                      >
                        Paltai
                      </div>
                    ) : null}
                    <div
                      className={`text-muted-foreground ${lotColClass} text-center text-xs font-medium sm:text-left sm:text-sm`}
                    >
                      <span className="sm:hidden">Lot</span>
                      <span className="hidden sm:inline">Lot #</span>
                    </div>
                  </div>

                  <div className="divide-border divide-y">
                    {field.state.value.map((row, index) => {
                      const quantityLocked = isRowQuantityLocked(row.id);
                      return (
                      <div
                        key={row.id}
                        className={`${rowShellClass} ${gridClass}`}
                      >
                      <div className={`${sizeColClass} min-w-0`}>
                        {row.isExtra ? (
                          <form.Field
                            name={`gatePass.quantities[${index}].size`}
                            validators={{ onChange: allowedSizeSchema }}
                          >
                            {(subField) => (
                              <BagSizeSelectField
                                id={subField.name}
                                name={subField.name}
                                value={subField.state.value}
                                rowIndex={index}
                                options={bagSizeOptions}
                                labelClassName="sr-only"
                                triggerClassName="h-9 px-1.5 text-base sm:px-2 sm:text-sm"
                                isInvalid={isFieldInvalid(subField.state.meta)}
                                errors={subField.state.meta.errors}
                                onBlur={subField.handleBlur}
                                onValueChange={subField.handleChange}
                                disabled={quantityLocked}
                              />
                            )}
                          </form.Field>
                        ) : (
                          <FixedBagSizeLabel
                            size={row.size}
                            label={sizeLabelById.get(row.size)}
                            rowIndex={index}
                          />
                        )}
                      </div>

                      <div className={qtyColClass}>
                        <form.Field
                          name={`gatePass.quantities[${index}].qty`}
                          validators={{
                            onChange: incomingQuantityRowSchema.shape.qty,
                          }}
                        >
                          {(subField) => {
                            const isInvalid = isFieldInvalid(subField.state.meta);
                            const sizeLabel =
                              sizeLabelById.get(row.size) || row.size || `row ${index + 1}`;
                            return (
                              <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                <FieldLabel htmlFor={subField.name} className="sr-only">
                                  Qty ({sizeLabel})
                                </FieldLabel>
                                <Input
                                  {...numericInputProps}
                                  id={subField.name}
                                  name={subField.name}
                                  inputMode="numeric"
                                  placeholder="Qty"
                                  value={subField.state.value ?? ''}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) => {
                                    const nextQty = parseOptionalNumber(e.target.value);
                                    subField.handleChange(nextQty);
                                    applyAutoLotForRow(row.id, index, nextQty);
                                  }}
                                  aria-invalid={isInvalid}
                                  disabled={quantityLocked}
                                  title={
                                    quantityLocked
                                      ? 'Quantity cannot be changed because stock has moved'
                                      : undefined
                                  }
                                  className={`${compactInputClass} w-full min-w-0 tabular-nums`}
                                />
                                {isInvalid && <FieldError errors={subField.state.meta.errors} />}
                              </Field>
                            );
                          }}
                        </form.Field>
                      </div>

                      {enableWeightTracking ? (
                        <div className={weightColClass}>
                          <form.Field
                            name={`gatePass.quantities[${index}].weight`}
                            validators={{
                              onChange: incomingQuantityRowSchema.shape.weight,
                            }}
                          >
                            {(subField) => {
                              const isInvalid = isFieldInvalid(subField.state.meta);
                              const sizeLabel =
                                sizeLabelById.get(row.size) || row.size || `row ${index + 1}`;
                              return (
                                <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                  <FieldLabel htmlFor={subField.name} className="sr-only">
                                    Weight ({sizeLabel})
                                  </FieldLabel>
                                  <Input
                                    {...numericInputProps}
                                    id={subField.name}
                                    name={subField.name}
                                    inputMode="decimal"
                                    step="0.001"
                                    placeholder="Wt"
                                    value={subField.state.value ?? ''}
                                    onBlur={subField.handleBlur}
                                    onChange={(e) =>
                                      subField.handleChange(parseOptionalNumber(e.target.value))
                                    }
                                    aria-invalid={isInvalid}
                                    disabled={quantityLocked}
                                    title={
                                      quantityLocked
                                        ? 'Weight cannot be changed because stock has moved'
                                        : undefined
                                    }
                                    className={`${compactInputClass} w-full min-w-0 tabular-nums`}
                                  />
                                  {isInvalid && <FieldError errors={subField.state.meta.errors} />}
                                </Field>
                              );
                            }}
                          </form.Field>
                        </div>
                      ) : null}

                      <div className={locationColClass}>
                        <form.Field
                          name={`gatePass.quantities[${index}].chamber`}
                          validators={{
                            onChange: incomingQuantityRowSchema.shape.chamber,
                          }}
                        >
                          {(subField) => {
                            const isInvalid = isFieldInvalid(subField.state.meta);
                            const sizeLabel =
                              sizeLabelById.get(row.size) || row.size || `row ${index + 1}`;

                            return (
                              <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                <FieldLabel htmlFor={subField.name} className="sr-only">
                                  Chamber ({sizeLabel})
                                </FieldLabel>
                                <LocationOptionCombobox
                                  id={subField.name}
                                  name={subField.name}
                                  value={subField.state.value}
                                  onValueChange={(chamberId) => {
                                    subField.handleChange(chamberId);
                                    form.setFieldValue(`gatePass.quantities[${index}].floor`, '');
                                  }}
                                  onBlur={subField.handleBlur}
                                  isInvalid={isInvalid}
                                  options={chamberOptions}
                                  placeholder="Ch"
                                  popupSearchPlaceholder="Search chamber..."
                                  emptyMessage="No chambers found."
                                />
                                {isInvalid && <FieldError errors={subField.state.meta.errors} />}
                              </Field>
                            );
                          }}
                        </form.Field>
                      </div>

                      <div className={locationColClass}>
                        <form.Subscribe
                          selector={(state) => state.values.gatePass.quantities[index]?.chamber ?? ''}
                        >
                          {(chamberId) => {
                            const floorOptions = floorOptionsForChamber(chambers, chamberId);
                            const sizeLabel =
                              sizeLabelById.get(row.size) || row.size || `row ${index + 1}`;

                            return (
                              <form.Field
                                name={`gatePass.quantities[${index}].floor`}
                                validators={{
                                  onChange: incomingQuantityRowSchema.shape.floor,
                                }}
                              >
                                {(subField) => {
                                  const isInvalid = isFieldInvalid(subField.state.meta);

                                  return (
                                    <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                      <FieldLabel htmlFor={subField.name} className="sr-only">
                                        Floor ({sizeLabel})
                                      </FieldLabel>
                                      {/* Remount when chamber changes so Combobox picks up new floor items. */}
                                      <LocationOptionCombobox
                                        key={`floor-${index}-${chamberId || 'none'}`}
                                        id={subField.name}
                                        name={subField.name}
                                        value={subField.state.value}
                                        onValueChange={subField.handleChange}
                                        onBlur={subField.handleBlur}
                                        isInvalid={isInvalid}
                                        options={floorOptions}
                                        placeholder="Fl"
                                        popupSearchPlaceholder="Search floor..."
                                        emptyMessage={
                                          chamberId
                                            ? 'No floors found.'
                                            : 'Select a chamber first.'
                                        }
                                        disabled={!chamberId}
                                      />
                                      {isInvalid && (
                                        <FieldError errors={subField.state.meta.errors} />
                                      )}
                                    </Field>
                                  );
                                }}
                              </form.Field>
                            );
                          }}
                        </form.Subscribe>
                      </div>

                      <div className={locationColClass}>
                        <form.Field
                          name={`gatePass.quantities[${index}].row`}
                          validators={{
                            onChange: incomingQuantityRowSchema.shape.row,
                          }}
                        >
                          {(subField) => {
                            const isInvalid = isFieldInvalid(subField.state.meta);
                            const sizeLabel =
                              sizeLabelById.get(row.size) || row.size || `row ${index + 1}`;
                            return (
                              <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                <FieldLabel htmlFor={subField.name} className="sr-only">
                                  Row ({sizeLabel})
                                </FieldLabel>
                                <div
                                  className={
                                    row.isExtra && !quantityLocked
                                      ? 'flex min-w-0 items-start gap-1'
                                      : 'min-w-0'
                                  }
                                >
                                  <Input
                                    id={subField.name}
                                    name={subField.name}
                                    value={subField.state.value}
                                    onBlur={subField.handleBlur}
                                    onChange={(e) =>
                                      subField.handleChange(normalizeUppercase(e.target.value))
                                    }
                                    aria-invalid={isInvalid}
                                    placeholder="R"
                                    autoComplete="off"
                                    className={
                                      row.isExtra && !quantityLocked
                                        ? `${locationInputClass} min-w-0 flex-1`
                                        : `${locationInputClass} w-full min-w-0`
                                    }
                                  />
                                  {row.isExtra && !quantityLocked ? (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="size-8 shrink-0 sm:size-9"
                                      aria-label={`Remove row ${index + 1}`}
                                      onClick={() => field.removeValue(index)}
                                    >
                                      <Trash2 className="size-3.5 sm:size-4" aria-hidden />
                                    </Button>
                                  ) : null}
                                </div>
                                {isInvalid && <FieldError errors={subField.state.meta.errors} />}
                              </Field>
                            );
                          }}
                        </form.Field>
                      </div>

                      {enablePaltai ? (
                        <div className={paltaiColClass}>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-8 w-full px-1.5 text-xs sm:h-9 sm:px-2 sm:text-sm"
                            disabled={(row.qty ?? 0) <= 0}
                            onClick={() => setPaltaiRowIndex(index)}
                          >
                            <span className="truncate">Add Paltai</span>
                            {(row.previousLocation?.length ?? 0) > 0 ? (
                              <Badge
                                variant="secondary"
                                className="ml-1 shrink-0 px-1.5 py-0 text-[10px] tabular-nums"
                              >
                                {row.previousLocation.length}
                              </Badge>
                            ) : null}
                          </Button>
                        </div>
                      ) : null}

                      <div className={lotColClass}>
                        <form.Field
                          name={`gatePass.quantities[${index}].lotNumber`}
                          validators={{
                            onChange: incomingQuantityRowSchema.shape.lotNumber,
                          }}
                        >
                          {(subField) => {
                            const isInvalid = isFieldInvalid(subField.state.meta);
                            const sizeLabel =
                              sizeLabelById.get(row.size) || row.size || `row ${index + 1}`;
                            return (
                              <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                <FieldLabel htmlFor={subField.name} className="sr-only">
                                  Lot number ({sizeLabel})
                                </FieldLabel>
                                <Input
                                  id={subField.name}
                                  name={subField.name}
                                  value={subField.state.value}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) =>
                                    subField.handleChange(normalizeUppercase(e.target.value))
                                  }
                                  aria-invalid={isInvalid}
                                  placeholder="Lot"
                                  autoComplete="off"
                                  className={`${locationInputClass} w-full min-w-0`}
                                />
                                {isInvalid && <FieldError errors={subField.state.meta.errors} />}
                              </Field>
                            );
                          }}
                        </form.Field>
                      </div>
                    </div>
                      );
                    })}
                  </div>
                </div>

                <QuantitiesBulkActions
                  form={form}
                  bagSizes={bagSizes}
                  onAddRow={() => field.pushValue(createEmptyIncomingQuantityRow())}
                  lockQuantities={lockQuantities}
                />

                {field.state.meta.isTouched && field.state.meta.errors.length > 0 ? (
                  <div className="border-border border-t px-3 py-2">
                    <FieldError errors={field.state.meta.errors} />
                  </div>
                ) : null}

                {enablePaltai ? (
                  <AddPaltaiDialog
                    open={paltaiRowIndex != null && paltaiRow != null}
                    onOpenChange={(open) => {
                      if (!open) setPaltaiRowIndex(null);
                    }}
                    bagSizeLabel={
                      paltaiRow
                        ? sizeLabelById.get(paltaiRow.size) || paltaiRow.size
                        : ''
                    }
                    currentChamber={paltaiRow?.chamber ?? ''}
                    currentFloor={paltaiRow?.floor ?? ''}
                    previousLocation={paltaiRow?.previousLocation ?? []}
                    onConfirm={(nextLocation) => {
                      if (paltaiRowIndex == null) return;
                      const current = field.state.value[paltaiRowIndex];
                      if (!current) return;
                      const nextRows = [...field.state.value];
                      nextRows[paltaiRowIndex] = applyIncomingPaltaiLocation(current, nextLocation);
                      form.setFieldValue('gatePass.quantities', nextRows);
                    }}
                  />
                ) : null}
              </>
            );
          }}
        </form.Field>
      </div>

      <form.Subscribe
        selector={(state) => ({
          quantities: state.values.gatePass.quantities,
          farmerAccountId: state.values.gatePass.farmerAccountId,
        })}
        children={({ quantities, farmerAccountId }) => {
          const totals = lotTotalsFromQuantities(quantities);
          const totalBags = totals.bags;
          const totalWeight = totals.weight;
          const selectedFarmer = farmerStorageLinks.find(
            (link) => link._id === farmerAccountId,
          );
          const costPerBag = selectedFarmer?.costPerBag;
          const rateUnit: RateUnit = selectedFarmer?.rateUnit ?? 'bag';
          const showTotalRent = Boolean(farmerAccountId) && typeof costPerBag === 'number';
          const totalRent = showTotalRent ? billingAmount(costPerBag, rateUnit, totals) : 0;
          const rentQuantity = billingQuantity(rateUnit, totals);

          return (
            <div className="divide-border border-border bg-muted/30 mt-4 divide-y rounded-lg border">
              <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
                <span className="text-foreground text-sm font-semibold">Total bags</span>
                <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
                  {totalBags.toLocaleString('en-IN')}
                </span>
              </div>
              {enableWeightTracking ? (
                <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
                  <span className="text-foreground text-sm font-semibold">Total weight</span>
                  <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
                    {totalWeight.toLocaleString('en-IN')}
                  </span>
                </div>
              ) : null}
              {showTotalRent ? (
                <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4">
                  <span className="text-foreground text-sm font-semibold">Total rent</span>
                  <div className="shrink-0 text-right">
                    <span className="font-heading text-foreground block text-xl font-semibold tabular-nums">
                      {formatInr(totalRent)}
                    </span>
                    <span className="text-muted-foreground mt-0.5 block text-xs tabular-nums">
                      ({rentQuantity.toLocaleString('en-IN')} {rateUnit} × {formatInr(costPerBag)})
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          );
        }}
      />
    </FieldSet>
  );
}
