import { useMemo } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { DatePickerInput } from '@/components/date-picker'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type {
  ShedGradingFormValues,
  ShedGradingQuantityRow,
} from '@/features/shed/schemas/shed-grading-form-types'
import {
  gradingTotalWeightKg,
  sumGradingBags,
} from '@/features/shed/schemas/shed-grading-form-types'
import {
  formatGradingCount,
  formatGradingKg,
} from '@/features/shed/utils/grading-formatters'
import type { GradingSourcePass } from '@/features/shed/utils/grading-source-pass'
import { aggregateGradingSourceSizeLots } from '@/features/shed/utils/grading-source-pass'
import { BAG_TYPES } from '@/lib/constants'
import { numericInputProps, parseOptionalNumber } from '@/lib/form-utils'

const bagTypeOptions = BAG_TYPES.map((value) => ({ value, label: value }))

type ShedGradingDetailsStepProps = {
  values: ShedGradingFormValues
  selectedGatePasses: GradingSourcePass[]
  varietyLabel: string
  bagSizeOptions: Array<{ value: string; label: string }>
  bagSizeLabelById: Map<string, string>
  onChange: (patch: Partial<ShedGradingFormValues>) => void
  updateQuantity: (index: number, patch: Partial<ShedGradingQuantityRow>) => void
  addQuantityRow: () => void
  removeQuantityRow: (index: number) => void
  clearQuantities: () => void
}

export function ShedGradingDetailsStep({
  values,
  selectedGatePasses,
  varietyLabel,
  bagSizeOptions,
  bagSizeLabelById,
  onChange,
  updateQuantity,
  addQuantityRow,
  removeQuantityRow,
  clearQuantities,
}: ShedGradingDetailsStepProps) {
  const totalBags = sumGradingBags(values.quantities)
  const totalWeightKg = gradingTotalWeightKg(values.quantities)
  const inputSizeLots = useMemo(
    () => aggregateGradingSourceSizeLots(selectedGatePasses),
    [selectedGatePasses],
  )
  const incomingBags = inputSizeLots.reduce((sum, lot) => sum + lot.quantity, 0)
  const hasIncomingWeight = inputSizeLots.some((lot) => lot.weightKg != null)
  const incomingWeightTotal = inputSizeLots.reduce<number>(
    (sum, lot) => sum + (lot.weightKg ?? 0),
    0,
  )

  return (
    <div className="flex flex-col gap-10">
      <FieldSet>
        <FieldLegend className="text-lg font-semibold">General Information</FieldLegend>
        <FieldDescription>Basic details for this grading pass.</FieldDescription>
        <FieldGroup className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="shed-grading-manual-gp">Manual Gate Pass No.</FieldLabel>
            <Input
              id="shed-grading-manual-gp"
              placeholder="e.g. 1024 (optional)"
              className="tabular-nums"
              value={values.manualParchiNumber}
              onChange={(event) => onChange({ manualParchiNumber: event.target.value })}
            />
            <FieldDescription>Leave blank if no manual slip number was issued.</FieldDescription>
          </Field>
          <Field>
            <DatePickerInput
              id="shed-grading-date"
              label="Date"
              value={values.date ? new Date(values.date) : undefined}
              onChange={(date) => onChange({ date: date ? date.toISOString() : '' })}
              placeholder="Pick a date"
            />
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSeparator />

      <FieldSet>
        <FieldLegend className="font-heading text-lg font-semibold">Enter Quantities</FieldLegend>
        <FieldDescription>
          Enter graded bag counts by size. Rows with zero or empty quantity are ignored on submit.
        </FieldDescription>

        {selectedGatePasses.length > 0 ? (
          <div className="mt-4 w-full max-w-xl">
            <p className="text-foreground mb-1 text-sm font-semibold">Input material summary</p>
            <p className="text-foreground mb-2 text-sm">
              Variety:{' '}
              <span className="font-semibold">{varietyLabel.trim() || '—'}</span>
            </p>
            <FieldDescription className="mb-3">
              Combined remaining bags from selected passes for this variety, by size. All quantities
              below will be taken into grading.
            </FieldDescription>
            <div className="border-border bg-card overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[320px] text-sm">
                <thead className="border-border bg-muted/50 border-b">
                  <tr>
                    <th className="text-muted-foreground px-4 py-2.5 text-left text-sm font-medium">
                      Size
                    </th>
                    <th className="text-muted-foreground px-4 py-2.5 text-right text-sm font-medium">
                      Qty
                    </th>
                    <th className="text-muted-foreground px-4 py-2.5 text-right text-sm font-medium">
                      Weight
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {inputSizeLots.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-muted-foreground px-4 py-6 text-center text-sm"
                      >
                        No remaining bags on the selected passes.
                      </td>
                    </tr>
                  ) : (
                    inputSizeLots.map((lot) => (
                      <tr key={lot.commoditySizeId}>
                        <td className="px-4 py-2.5 text-sm font-medium">{lot.sizeLabel}</td>
                        <td className="px-4 py-2.5 text-right text-sm font-medium tabular-nums">
                          {formatGradingCount(lot.quantity)}
                        </td>
                        <td className="text-muted-foreground px-4 py-2.5 text-right text-sm font-medium tabular-nums">
                          {lot.weightKg == null ? (
                            '—'
                          ) : (
                            <>
                              {formatGradingKg(lot.weightKg)}
                              <span className="ml-1 text-xs font-normal">kg</span>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {inputSizeLots.length > 0 ? (
                  <tfoot className="border-border border-t">
                    <tr>
                      <td className="px-4 py-2.5 text-sm font-semibold">Total input</td>
                      <td className="px-4 py-2.5 text-right text-sm font-semibold tabular-nums">
                        {formatGradingCount(incomingBags)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-sm font-semibold tabular-nums">
                        {hasIncomingWeight ? (
                          <>
                            {formatGradingKg(incomingWeightTotal)}
                            <span className="text-muted-foreground ml-1 text-xs font-normal">
                              kg
                            </span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          </div>
        ) : null}

        <div className="border-border mt-5 rounded-lg border">
          <div className="border-border bg-muted/50 hidden border-b px-3 py-2.5 md:grid md:grid-cols-12 md:gap-3">
            <div className="text-muted-foreground col-span-3 text-sm font-medium">Size</div>
            <div className="text-muted-foreground col-span-2 text-sm font-medium">Qty</div>
            <div className="text-muted-foreground col-span-3 text-sm font-medium">Bag type</div>
            <div className="text-muted-foreground col-span-3 text-right text-sm font-medium">
              wt (kg)/bag
            </div>
            <div className="col-span-1" aria-hidden />
          </div>

          <div className="divide-border divide-y">
            {values.quantities.map((row, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 px-3 py-3 md:grid-cols-12 md:items-start md:gap-3 md:py-2.5"
              >
                <div className="md:col-span-3">
                  {row.isExtra ? (
                    <Field className="gap-1.5">
                      <FieldLabel htmlFor={`shed-grading-qty-size-${index}`} className="md:sr-only">
                        Size
                      </FieldLabel>
                      <Select
                        items={bagSizeOptions}
                        value={row.size || null}
                        onValueChange={(value) => {
                          if (typeof value === 'string') updateQuantity(index, { size: value })
                        }}
                      >
                        <SelectTrigger
                          id={`shed-grading-qty-size-${index}`}
                          className="h-11 w-full"
                        >
                          <SelectValue placeholder="Select size…" />
                        </SelectTrigger>
                        <SelectContent>
                          {bagSizeOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  ) : (
                    <div className="flex h-11 items-center">
                      <span className="text-foreground text-sm font-medium">
                        {bagSizeLabelById.get(row.size) ?? row.size}
                      </span>
                    </div>
                  )}
                </div>

                <div className="md:col-span-2">
                  <Field className="gap-0">
                    <FieldLabel htmlFor={`shed-grading-qty-${index}`} className="md:sr-only">
                      Qty ({bagSizeLabelById.get(row.size) || row.size || `row ${index + 1}`})
                    </FieldLabel>
                    <Input
                      id={`shed-grading-qty-${index}`}
                      {...numericInputProps}
                      inputMode="numeric"
                      placeholder="Qty"
                      className="tabular-nums"
                      value={row.qty ?? ''}
                      onChange={(event) =>
                        updateQuantity(index, {
                          qty: parseOptionalNumber(event.target.value),
                        })
                      }
                    />
                  </Field>
                </div>

                <div className="md:col-span-3">
                  <Field className="gap-0">
                    <FieldLabel htmlFor={`shed-grading-bag-type-${index}`} className="md:sr-only">
                      Bag type
                    </FieldLabel>
                    <Select
                      items={bagTypeOptions}
                      value={row.bagType}
                      onValueChange={(value) => {
                        if (value === 'JUTE' || value === 'LENO') {
                          updateQuantity(index, { bagType: value })
                        }
                      }}
                    >
                      <SelectTrigger
                        id={`shed-grading-bag-type-${index}`}
                        className="h-11 w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {bagTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="flex gap-2 md:col-span-3 md:gap-0">
                  <Field className="min-w-0 flex-1 gap-0">
                    <FieldLabel htmlFor={`shed-grading-weight-${index}`} className="md:sr-only">
                      Weight kg per bag
                    </FieldLabel>
                    <Input
                      id={`shed-grading-weight-${index}`}
                      {...numericInputProps}
                      step="0.01"
                      inputMode="decimal"
                      placeholder="kg/bag"
                      className="tabular-nums md:text-right"
                      value={row.weight ?? ''}
                      onChange={(event) =>
                        updateQuantity(index, {
                          weight: parseOptionalNumber(event.target.value),
                        })
                      }
                    />
                  </Field>
                  {row.isExtra ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11 shrink-0 md:hidden"
                      aria-label={`Remove row ${index + 1}`}
                      onClick={() => removeQuantityRow(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>

                <div className="hidden justify-end md:col-span-1 md:flex">
                  {row.isExtra ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-10"
                      aria-label={`Remove row ${index + 1}`}
                      onClick={() => removeQuantityRow(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="border-border flex flex-wrap gap-3 border-t px-3 py-3">
            <Button type="button" variant="outline" className="h-11" onClick={addQuantityRow}>
              <Plus className="size-4" />
              Add more
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={clearQuantities}>
              Clear quantities
            </Button>
          </div>
        </div>

        <FieldDescription className="mt-2">
          Quantity and weight per bag (kg) by size. Graded output may exceed the original bag
          count after sorting and 50 kg repacking.
        </FieldDescription>

        <div className="mt-4 flex flex-col gap-3">
          <div className="border-border bg-muted/30 flex items-center justify-between rounded-lg border px-4 py-3 sm:px-6 sm:py-4">
            <span className="text-foreground text-sm font-semibold">Total graded bags</span>
            <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
              {totalBags}
            </span>
          </div>
          <div className="border-border bg-muted/30 flex items-center justify-between rounded-lg border px-4 py-3 sm:px-6 sm:py-4">
            <span className="text-foreground text-sm font-semibold">Total weight</span>
            <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
              {formatGradingKg(totalWeightKg)}
              <span className="text-muted-foreground ml-1.5 font-sans text-base font-medium">
                kg
              </span>
            </span>
          </div>
        </div>
      </FieldSet>

      <FieldSeparator />

      <FieldSet>
        <FieldLegend className="font-heading text-lg font-semibold">Wastage</FieldLegend>
        <FieldDescription>
          Record rotten or damaged bags discarded during sorting. This is separate from graded
          output and is not restocked onto the shed.
        </FieldDescription>
        <FieldGroup className="mt-5 max-w-xs">
          <Field>
            <FieldLabel htmlFor="shed-grading-wastage">Wastage (bags)</FieldLabel>
            <Input
              id="shed-grading-wastage"
              {...numericInputProps}
              inputMode="numeric"
              placeholder="0"
              className="tabular-nums"
              value={values.wastageQuantity ?? ''}
              onChange={(event) =>
                onChange({ wastageQuantity: parseOptionalNumber(event.target.value) })
              }
            />
            <FieldDescription>Leave blank for no wastage.</FieldDescription>
          </Field>
        </FieldGroup>
        <div className="mt-4 max-w-xs">
          <div className="border-border bg-muted/30 flex items-center justify-between rounded-lg border px-4 py-3 sm:px-6 sm:py-4">
            <span className="text-foreground text-sm font-semibold">Wastage (bags)</span>
            <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
              {formatGradingCount(values.wastageQuantity ?? 0)}
            </span>
          </div>
        </div>
      </FieldSet>

      <FieldSeparator />

      <FieldSet>
        <FieldLegend className="text-lg font-semibold">Additional Notes</FieldLegend>
        <Field className="mt-5">
          <FieldLabel htmlFor="shed-grading-remarks" className="sr-only">
            Remarks
          </FieldLabel>
          <Textarea
            id="shed-grading-remarks"
            placeholder="Add any additional comments or observations (Optional)"
            value={values.remarks}
            onChange={(event) => onChange({ remarks: event.target.value })}
          />
        </Field>
      </FieldSet>
    </div>
  )
}