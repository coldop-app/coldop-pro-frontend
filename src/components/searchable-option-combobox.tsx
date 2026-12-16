import { useRef, type RefObject } from 'react';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '@/components/ui/combobox';
import { InputGroup } from '@/components/ui/input-group';
import { cn } from '@/lib/utils';

export type ComboboxOption = {
  id: string;
  label: string;
};

export type SearchableOptionComboboxProps = {
  id: string;
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur: () => void;
  isInvalid: boolean;
  placeholder: string;
  popupSearchPlaceholder?: string;
  emptyMessage: string;
  options: ComboboxOption[];
  sortedOptions: ComboboxOption[];
  search: string;
  setSearch: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  portalContainer?: RefObject<HTMLElement | null>;
  disabled?: boolean;
  triggerClassName?: string;
};

// eslint-disable-next-line react-refresh/only-export-components
export function filterAndSortOptions(query: string, options: ComboboxOption[]): ComboboxOption[] {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return options;
  }

  const filtered = options.filter((option) => option.label.toLowerCase().includes(normalized));

  return filtered.sort((a, b) => {
    const aStarts = a.label.toLowerCase().startsWith(normalized);
    const bStarts = b.label.toLowerCase().startsWith(normalized);
    if (aStarts && !bStarts) return -1;
    if (!aStarts && bStarts) return 1;
    return a.label.localeCompare(b.label);
  });
}

export function SearchableOptionCombobox({
  id,
  name,
  value,
  onValueChange,
  onBlur,
  isInvalid,
  placeholder,
  popupSearchPlaceholder,
  emptyMessage,
  options,
  sortedOptions,
  search,
  setSearch,
  open,
  setOpen,
  portalContainer,
  disabled = false,
  triggerClassName,
}: SearchableOptionComboboxProps) {
  const selected = options.find((option) => option.id === value) ?? null;
  const popupPlaceholder = popupSearchPlaceholder ?? placeholder;
  const triggerRef = useRef<HTMLButtonElement>(null);
  // Ignore the focus we restore after close so the popup does not reopen.
  const suppressOpenOnFocusRef = useRef(false);

  const focusTriggerWithoutOpening = () => {
    suppressOpenOnFocusRef.current = true;
    triggerRef.current?.focus({ preventScroll: true });
  };

  return (
    <Combobox
      items={sortedOptions}
      itemToStringValue={(option) => option.label}
      value={selected}
      inputValue={search}
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setSearch('');
          return;
        }

        const reason = eventDetails.reason;
        // After select / Escape, put focus back on the trigger so Tab continues
        // to the next field. Outside click leaves focus where the user clicked.
        if (reason === 'item-press' || reason === 'escape-key' || reason === 'close-press') {
          queueMicrotask(() => {
            focusTriggerWithoutOpening();
          });
          return;
        }

        // Guard against any accidental focus bounce reopening the popup.
        suppressOpenOnFocusRef.current = true;
        queueMicrotask(() => {
          suppressOpenOnFocusRef.current = false;
        });
      }}
      disabled={disabled}
      autoHighlight={'always' as unknown as boolean}
      onInputValueChange={(inputValue) => {
        setSearch(inputValue);
      }}
      onValueChange={(val) => {
        onValueChange(val ? val.id : '');
        setSearch('');
        setOpen(false);
      }}
    >
      <InputGroup className="w-full min-w-0">
        <ComboboxTrigger
          ref={triggerRef}
          id={id}
          name={name}
          type="button"
          aria-invalid={isInvalid}
          onBlur={onBlur}
          onPointerDown={() => {
            // Intentional press — always allow this focus/click to open.
            suppressOpenOnFocusRef.current = false;
          }}
          onFocus={() => {
            if (suppressOpenOnFocusRef.current) {
              suppressOpenOnFocusRef.current = false;
              return;
            }
            if (!disabled) {
              setOpen(true);
            }
          }}
          disabled={disabled}
          className={cn(
            'focus-visible:border-ring focus-visible:ring-ring/30 flex h-9 min-h-9 w-full min-w-0 flex-1 cursor-default items-center justify-between gap-2 rounded-4xl border border-transparent bg-transparent px-3 py-0 text-left text-sm font-normal shadow-none focus-visible:ring-3',
            !selected && 'text-muted-foreground',
            triggerClassName,
          )}
        >
          <span className="min-w-0 flex-1 truncate">{selected?.label ?? placeholder}</span>
        </ComboboxTrigger>
      </InputGroup>
      <ComboboxContent container={portalContainer} finalFocus={false}>
        <ComboboxInput
          showTrigger={false}
          placeholder={popupPlaceholder}
          aria-label={popupPlaceholder}
        />
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        <ComboboxList>
          {(option) => (
            <ComboboxItem key={option.id} value={option}>
              {option.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
