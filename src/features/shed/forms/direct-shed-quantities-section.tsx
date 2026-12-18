import { Plus, Trash2 } from 'lucide-react'
import * as z from 'zod'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  BagSizeSelectField,
  FixedBagSizeLabel,
  type BagSizeOption,
} from '@/components/bag-quantity-size-field'
import {
  averageWeightPerBag,
  createEmptyDirectShedQuantityRow,
  directShedQuantityRowSchema,
  sumDirectShedNetWeight,
  sumDirectShedQuantityBags,
  type DirectShedQuantityRow,
} from '@/features/shed/schemas/direct-shed-form-schema'
import { numericInputProps, parseOptionalNumber } from '@/lib/form-utils'

function isFieldInvalid(meta: { isTouched: boolean; isValid: boolean }) {
  return meta.isTouched && !meta.isValid
}

const compactInputClass =
  'h-9 px-1.5 text-base placeholder:text-base sm:px-2 sm:text-sm sm:placeholder:text-sm'

type DirectShedQuantitiesSectionProps = {
  // Wizard / create form API — only Field + array helpers are used.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any
  bagSizes: string[]
  bagSizeOptions: BagSizeOption[]
  enableWeightTracking?: boolean
  /** Field path prefix for nested wizard values (e.g. `directShedDetails`). */
  namePrefix?: string
}

export function DirectShedQuantitiesSection({
  form,
  bagSizes,
  bagSizeOptions,
  enableWeightTracking = false,
  namePrefix = 'directShedDetails',
}: DirectShedQuantitiesSectionProps) {
  const sizeLabelById = new Map(bagSizeOptions.map((option) => [option.id, option.label]))
  const quantitiesName = `${namePrefix}.quantities` as const
  const sizeName = (index: number) => `${namePrefix}.quantities[${index}].size` as const
  const qtyName = (index: number) => `${namePrefix}.quantities[${index}].qty` as const
  const weightName = (index: number) => `${namePrefix}.quantities[${index}].weight` as const

  const allowedSizeSchema = z
    .string()
    .refine((value) => value !== '', 'Select a bag size.')
    .refine(
      (value) => bagSizes.length === 0 || bagSizes.includes(value),
      'Select a valid bag size.',
    )

  const gridClass = enableWeightTracking
    ? 'grid w-full grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_auto] gap-1.5'
    : 'grid w-full grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_auto] gap-1.5'
  const rowShellClass = 'items-start px-2 py-2 sm:px-2.5 sm:py-2'

  return (
    <FieldSet>
      <FieldLegend className="font-heading text-base font-semibold">Enter Quantities</FieldLegend>
      <FieldDescription>
        Enter bag counts by size. Rows with zero or empty quantity are ignored on submit.
        {enableWeightTracking
          ? ' Enter weight per bag (kg) for each line with a quantity.'
          : null}
      </FieldDescription>

      <div className="border-border mt-5 overflow-hidden rounded-lg border">
        <form.Field name={quantitiesName} mode="array">
          {(field: {
            state: { value: DirectShedQuantityRow[] }
            removeValue: (index: number) => void
            pushValue: (value: ReturnType<typeof createEmptyDirectShedQuantityRow>) => void
          }) => (
            <>
              <div className={`border-border bg-muted/50 border-b ${rowShellClass} ${gridClass}`}>
                <div className="text-muted-foreground text-xs font-medium sm:text-sm">Size</div>
                <div className="text-muted-foreground text-xs font-medium sm:text-sm">Qty</div>
                {enableWeightTracking ? (
                  <div className="text-muted-foreground text-xs font-medium sm:text-sm">
                    <span className="sm:hidden">Wt/bag</span>
                    <span className="hidden sm:inline">Wt/bag (kg)</span>
                  </div>
                ) : null}
                <div className="size-9" aria-hidden />
              </div>

              <div className="divide-border divide-y">
                {field.state.value.map((row, index) => (
                  <div key={row.id} className={`${rowShellClass} ${gridClass}`}>
                    <div className="min-w-0">
                      {row.isExtra ? (
                        <form.Field
                          name={sizeName(index)}
                          validators={{ onChange: allowedSizeSchema }}
                        >
                          {(subField: {
                            name: string
                            state: {
                              value: string
                              meta: {
                                isTouched: boolean
                                isValid: boolean
                                errors: unknown[]
                              }
                            }
                            handleBlur: () => void
                            handleChange: (value: string) => void
                          }) => (
                            <BagSizeSelectField
                              id={subField.name}
                              name={subField.name}
                              value={subField.state.value}
                              rowIndex={index}
                              options={bagSizeOptions}
                              labelClassName="sr-only"
                              triggerClassName="h-9 px-1.5 text-base sm:px-2 sm:text-sm"
                              isInvalid={isFieldInvalid(subField.state.meta)}
                              errors={subField.state.meta.errors as never}
                              onBlur={subField.handleBlur}
                              onValueChange={subField.handleChange}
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

                    <div className="min-w-0">
                      <form.Field
                        name={qtyName(index)}
                        validators={{ onChange: directShedQuantityRowSchema.shape.qty }}
                      >
                        {(subField: {
                          name: string
                          state: {
                            value: number | undefined
                            meta: {
                              isTouched: boolean
                              isValid: boolean
                              errors: unknown[]
                            }
                          }
                          handleBlur: () => void
                          handleChange: (value: number | undefined) => void
                        }) => {
                          const isInvalid = isFieldInvalid(subField.state.meta)
                          const sizeLabel =
                            sizeLabelById.get(row.size) || row.size || `row ${index + 1}`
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
                                onChange={(e) =>
                                  subField.handleChange(parseOptionalNumber(e.target.value))
                                }
                                aria-invalid={isInvalid}
                                className={`${compactInputClass} w-full min-w-0 tabular-nums`}
                              />
                              {isInvalid ? (
                                <FieldError errors={subField.state.meta.errors as never} />
                              ) : null}
                            </Field>
                          )
                        }}
                      </form.Field>
                    </div>

                    {enableWeightTracking ? (
                      <div className="min-w-0">
                        <form.Field
                          name={weightName(index)}
                          validators={{ onChange: directShedQuantityRowSchema.shape.weight }}
                        >
                          {(subField: {
                            name: string
                            state: {
                              value: number | undefined
                              meta: {
                                isTouched: boolean
                                isValid: boolean
                                errors: unknown[]
                              }
                            }
                            handleBlur: () => void
                            handleChange: (value: number | undefined) => void
                          }) => {
                            const isInvalid = isFieldInvalid(subField.state.meta)
                            const sizeLabel =
                              sizeLabelById.get(row.size) || row.size || `row ${index + 1}`
                            return (
                              <Field data-invalid={isInvalid} className="min-w-0 gap-0">
                                <FieldLabel htmlFor={subField.name} className="sr-only">
                                  Weight per bag ({sizeLabel})
                                </FieldLabel>
                                <Input
                                  {...numericInputProps}
                                  id={subField.name}
                                  name={subField.name}
                                  inputMode="decimal"
                                  step="0.001"
                                  placeholder="Wt/bag"
                                  value={subField.state.value ?? ''}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) =>
                                    subField.handleChange(parseOptionalNumber(e.target.value))
                                  }
                                  aria-invalid={isInvalid}
                                  className={`${compactInputClass} w-full min-w-0 tabular-nums`}
                                />
                                {isInvalid ? (
                                  <FieldError errors={subField.state.meta.errors as never} />
                                ) : null}
                              </Field>
                            )
                          }}
                        </form.Field>
                      </div>
                    ) : null}

                    <div className="flex size-9 items-center justify-center">
                      {row.isExtra ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove row ${index + 1}`}
                          onClick={() => field.removeValue(index)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-border border-t p-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full sm:w-auto"
                  onClick={() => field.pushValue(createEmptyDirectShedQuantityRow())}
                >
                  <Plus className="size-4" />
                  Add more
                </Button>
              </div>

              {(() => {
                const quantities = field.state.value
                const totalBags = sumDirectShedQuantityBags(quantities)
                const netWeight = sumDirectShedNetWeight(quantities)
                const avgPerBag = averageWeightPerBag(netWeight, totalBags)

                return (
                  <div className="divide-border border-border bg-muted/30 divide-y border-t">
                    <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
                      <span className="text-foreground text-sm font-semibold">Total bags</span>
                      <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
                        {totalBags.toLocaleString('en-IN')}
                      </span>
                    </div>
                    {enableWeightTracking ? (
                      <>
                        <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
                          <span className="text-foreground text-sm font-semibold">Net weight</span>
                          <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
                            {netWeight > 0
                              ? `${netWeight.toLocaleString('en-IN')} kg`
                              : '—'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
                          <span className="text-foreground text-sm font-semibold">
                            Avg weight/bag
                          </span>
                          <span className="font-heading text-foreground text-xl font-semibold tabular-nums">
                            {avgPerBag != null
                              ? `${avgPerBag.toLocaleString('en-IN')} kg`
                              : '—'}
                          </span>
                        </div>
                      </>
                    ) : null}
                  </div>
                )
              })()}
            </>
          )}
        </form.Field>
      </div>
    </FieldSet>
  )
}
