import { useMemo, useState } from 'react'
import {
  SearchableOptionCombobox,
  filterAndSortOptions,
  type ComboboxOption,
} from '@/components/searchable-option-combobox'
import {
  FieldDescription,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import type { ShedDispatchBagLine } from '@/features/shed/schemas/shed-dispatch-form-schema'
import { numericInputProps, parseOptionalNumber } from '@/lib/form-utils'

const compactInputClass =
  'h-9 px-1.5 text-base placeholder:text-base sm:px-2 sm:text-sm sm:placeholder:text-sm'

type ShedDispatchBagLinesSectionProps = {
  bagLines: ShedDispatchBagLine[]
  varietyOptions: ComboboxOption[]
  onChange: (next: ShedDispatchBagLine[]) => void
}

export function ShedDispatchBagLinesSection({
  bagLines,
  varietyOptions,
  onChange,
}: ShedDispatchBagLinesSectionProps) {
  const [varietySearchByRow, setVarietySearchByRow] = useState<Record<string, string>>({})
  const [varietyOpenByRow, setVarietyOpenByRow] = useState<Record<string, boolean>>({})

  const sortedBySearch = useMemo(() => {
    const cache = new Map<string, ComboboxOption[]>()
    return (search: string) => {
      const key = search.trim().toLowerCase()
      const cached = cache.get(key)
      if (cached) return cached
      const sorted = filterAndSortOptions(search, varietyOptions)
      cache.set(key, sorted)
      return sorted
    }
  }, [varietyOptions])

  const gridClass =
    'grid w-full grid-cols-[minmax(4.5rem,0.9fr)_minmax(0,1.8fr)_minmax(0,1fr)] gap-1.5 sm:gap-2'
  const rowShellClass = 'items-start px-2 py-2 sm:px-2.5 sm:py-2.5'

  function patchRow(index: number, patch: Partial<ShedDispatchBagLine>) {
    onChange(bagLines.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  return (
    <FieldSet>
      <FieldLegend className="font-heading text-base font-semibold">Bag lines</FieldLegend>
      <FieldDescription>
        Choose variety and quantity issued for each size. Empty quantity rows are ignored.
      </FieldDescription>

      <div className="border-border mt-5 overflow-hidden rounded-lg border">
        <div className={`border-border bg-muted/50 border-b ${rowShellClass} ${gridClass}`}>
          <div className="text-muted-foreground text-xs font-medium sm:text-sm">Size</div>
          <div className="text-muted-foreground text-xs font-medium sm:text-sm">Variety</div>
          <div className="text-muted-foreground text-xs font-medium sm:text-sm">
            <span className="sm:hidden">Qty</span>
            <span className="hidden sm:inline">Quantity Issued</span>
          </div>
        </div>

        <div className="divide-border divide-y">
          {bagLines.map((row, index) => {
            const search = varietySearchByRow[row.id] ?? ''
            const open = varietyOpenByRow[row.id] ?? false
            const sortedVarieties = sortedBySearch(search)

            return (
              <div key={row.id} className={`${rowShellClass} ${gridClass}`}>
                <div className="flex min-h-9 items-center">
                  <span className="text-sm font-semibold tracking-tight">{row.sizeLabel}</span>
                </div>

                <div className="min-w-0">
                  <SearchableOptionCombobox
                    id={`shed-dispatch-variety-${row.id}`}
                    name={`bagLines.${index}.varietyId`}
                    value={row.varietyId}
                    onValueChange={(value) => patchRow(index, { varietyId: value })}
                    onBlur={() => undefined}
                    isInvalid={false}
                    placeholder="Select variety"
                    emptyMessage="No varieties found."
                    options={varietyOptions}
                    sortedOptions={sortedVarieties}
                    search={search}
                    setSearch={(value) =>
                      setVarietySearchByRow((current) => ({ ...current, [row.id]: value }))
                    }
                    open={open}
                    setOpen={(next) =>
                      setVarietyOpenByRow((current) => ({ ...current, [row.id]: next }))
                    }
                    triggerClassName={compactInputClass}
                  />
                </div>

                <div className="min-w-0">
                  <Input
                    {...numericInputProps}
                    className={compactInputClass}
                    value={row.quantityIssued ?? ''}
                    onChange={(event) =>
                      patchRow(index, {
                        quantityIssued: parseOptionalNumber(event.target.value),
                      })
                    }
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </FieldSet>
  )
}
