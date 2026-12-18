import * as z from 'zod'

export const shedDispatchBagLineSchema = z.object({
  id: z.string(),
  sizeId: z.string(),
  sizeLabel: z.string().min(1),
  varietyId: z.string(),
  quantityIssued: z.number().nonnegative('Quantity cannot be negative.').optional(),
})

export type ShedDispatchBagLine = z.infer<typeof shedDispatchBagLineSchema>

function createBagLinesSchema() {
  return z.array(shedDispatchBagLineSchema).superRefine((rows, ctx) => {
    let hasActiveRow = false

    rows.forEach((row, index) => {
      const qty = row.quantityIssued ?? 0
      if (qty <= 0) return

      if (!row.varietyId.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Select a variety.',
          path: [index, 'varietyId'],
        })
      }

      hasActiveRow = true
    })

    if (!hasActiveRow) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Enter quantity for at least one size.',
        path: [],
      })
    }
  })
}

export const shedDispatchKindSchema = z.enum(['farmer', 'owner'])

export const shedDispatchFormSchema = z
  .object({
    dispatchKind: shedDispatchKindSchema,
    farmerAccountId: z.string(),
    manualGatePassNo: z.string(),
    date: z.string().datetime('Select a valid date.'),
    from: z.string().min(1, 'Enter source.'),
    to: z.string().min(1, 'Enter destination.'),
    truckNumber: z.string().min(1, 'Enter truck number.'),
    transportCompany: z.string(),
    lsNo: z.string(),
    driverName: z.string(),
    driverMobile: z.string(),
    bagLines: createBagLinesSchema(),
    netWeight: z.number().nonnegative('Net weight cannot be negative.').optional(),
    remarks: z.string().max(500, 'Use 500 characters or fewer.'),
  })
  .superRefine((value, ctx) => {
    if (value.dispatchKind === 'farmer' && !value.farmerAccountId.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a farmer.',
        path: ['farmerAccountId'],
      })
    }
  })

export type ShedDispatchFormValues = z.infer<typeof shedDispatchFormSchema>

let nextBagLineId = 0

function createBagLineId(): string {
  nextBagLineId += 1
  return `shed-dispatch-bag-${nextBagLineId}`
}

export function createDefaultShedDispatchBagLines(
  sizes: Array<{ id: string; name: string }>,
): ShedDispatchBagLine[] {
  return sizes.map((size) => ({
    id: createBagLineId(),
    sizeId: size.id,
    sizeLabel: size.name.trim() || size.id,
    varietyId: '',
    quantityIssued: undefined,
  }))
}

export function createDefaultShedDispatchFormValues(overrides?: {
  date?: string
  bagLines?: ShedDispatchBagLine[]
}): ShedDispatchFormValues {
  return {
    dispatchKind: 'farmer',
    farmerAccountId: '',
    manualGatePassNo: '',
    date: overrides?.date ?? new Date().toISOString(),
    from: '',
    to: '',
    truckNumber: '',
    transportCompany: '',
    lsNo: '',
    driverName: '',
    driverMobile: '',
    bagLines: overrides?.bagLines ?? [],
    netWeight: undefined,
    remarks: '',
  }
}

export function getActiveShedDispatchBagLines(bagLines: ShedDispatchBagLine[]) {
  return bagLines.filter((row) => (row.quantityIssued ?? 0) > 0)
}

export function sumShedDispatchQuantityIssued(bagLines: ShedDispatchBagLine[]) {
  return getActiveShedDispatchBagLines(bagLines).reduce(
    (sum, row) => sum + (row.quantityIssued ?? 0),
    0,
  )
}
