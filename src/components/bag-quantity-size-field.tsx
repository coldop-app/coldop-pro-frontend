import { useMemo, useState } from 'react';

import {
  filterAndSortOptions,
  SearchableOptionCombobox,
} from '@/components/searchable-option-combobox';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { cn } from '@/lib/utils';

export type BagSizeSelectValue = string;

export type BagSizeOption = {
  id: string;
  label: string;
};

type FixedBagSizeLabelProps = {
  size: string;
  label?: string;
  rowIndex: number;
};

/** Default bag-size rows: fixed label, order from configured sizes. */
export function FixedBagSizeLabel({ size, label, rowIndex }: FixedBagSizeLabelProps) {
  const display = label?.trim() || size;
  return (
    <div
      className="flex min-h-8 min-w-0 items-center sm:min-h-9"
      aria-label={`Size (row ${rowIndex + 1}): ${display}`}
    >
      <span className="text-foreground truncate text-xs font-medium sm:text-sm" title={display}>
        {display}
      </span>
    </div>
  );
}

type BagSizeSelectFieldProps = {
  id: string;
  name: string;
  value: string;
  rowIndex: number;
  sizes?: string[];
  options?: BagSizeOption[];
  isInvalid: boolean;
  errors?: Array<{ message?: string } | undefined>;
  labelClassName?: string;
  triggerClassName?: string;
  disabled?: boolean;
  onBlur: () => void;
  onValueChange: (value: BagSizeSelectValue) => void;
};

/** Extra quantity rows only: pick which bag size to add. */
export function BagSizeSelectField({
  id,
  name,
  value,
  rowIndex,
  sizes,
  options,
  isInvalid,
  errors,
  labelClassName = 'md:sr-only',
  triggerClassName,
  disabled = false,
  onBlur,
  onValueChange,
}: BagSizeSelectFieldProps) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const resolvedOptions: BagSizeOption[] = useMemo(
    () =>
      options ??
      (sizes ?? []).map((size) => ({
        id: size,
        label: size,
      })),
    [options, sizes],
  );

  const sortedOptions = useMemo(
    () => filterAndSortOptions(search, resolvedOptions),
    [search, resolvedOptions],
  );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={id} className={cn(labelClassName)}>
        Size (row {rowIndex + 1})
      </FieldLabel>
      <SearchableOptionCombobox
        id={id}
        name={name}
        value={value}
        onValueChange={(next) => onValueChange(next as BagSizeSelectValue)}
        onBlur={onBlur}
        isInvalid={isInvalid}
        placeholder="Select size"
        popupSearchPlaceholder="Search sizes"
        emptyMessage="No sizes found."
        options={resolvedOptions}
        sortedOptions={sortedOptions}
        search={search}
        setSearch={setSearch}
        open={open}
        setOpen={setOpen}
        disabled={disabled}
        triggerClassName={triggerClassName}
      />
      {isInvalid && <FieldError errors={errors} />}
    </Field>
  );
}
