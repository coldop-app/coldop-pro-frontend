import * as z from 'zod';
import { BAG_TYPES, DEFAULT_BAG_TYPE } from '@/lib/constants';

export const incomingLocationSchema = z.object({
  chamber: z.string(),
  floor: z.string(),
  row: z.string(),
});

export const incomingQuantityRowSchema = z.object({
  id: z.string(),
  size: z.string(),
  isExtra: z.boolean(),
  qty: z
    .number()
    .int('Quantity must be a whole number.')
    .nonnegative('Quantity cannot be negative.')
    .optional(),
  weight: z.number().nonnegative('Weight cannot be negative.').optional(),
  bagType: z.enum(BAG_TYPES),
  chamber: z.string(),
  floor: z.string(),
  row: z.string(),
  lotNumber: z.string(),
  previousLocation: z.array(incomingLocationSchema).default([]),
});

export type IncomingQuantitiesSchemaOptions = {
  requireWeight?: boolean;
};

export function createIncomingQuantitiesSchema(
  allowedSizes: string[] = [],
  options: IncomingQuantitiesSchemaOptions = {},
) {
  const requireWeight = options.requireWeight ?? false;

  return z.object({
    quantities: z.array(incomingQuantityRowSchema).superRefine((rows, ctx) => {
      let hasActiveRow = false;

      rows.forEach((row, index) => {
        if (row.isExtra && row.size === '') {
          ctx.addIssue({
            code: 'custom',
            message: 'Select a bag size.',
            path: [index, 'size'],
          });
          return;
        }

        if (row.size !== '' && allowedSizes.length > 0 && !allowedSizes.includes(row.size)) {
          ctx.addIssue({
            code: 'custom',
            message: 'Select a valid bag size.',
            path: [index, 'size'],
          });
        }

        const qty = row.qty ?? 0;

        if (qty <= 0) {
          return;
        }

        if (requireWeight && row.weight === undefined) {
          ctx.addIssue({
            code: 'custom',
            message: 'Weight is required when quantity is entered.',
            path: [index, 'weight'],
          });
        }

        if (!hasCompleteIncomingQuantityLocation(row)) {
          if (row.chamber.trim() === '') {
            ctx.addIssue({
              code: 'custom',
              message: 'Chamber is required when quantity is entered.',
              path: [index, 'chamber'],
            });
          }
          if (row.floor.trim() === '') {
            ctx.addIssue({
              code: 'custom',
              message: 'Floor is required when quantity is entered.',
              path: [index, 'floor'],
            });
          }
          if (row.row.trim() === '') {
            ctx.addIssue({
              code: 'custom',
              message: 'Row is required when quantity is entered.',
              path: [index, 'row'],
            });
          }
          return;
        }

        hasActiveRow = true;
      });

      if (!hasActiveRow) {
        ctx.addIssue({
          code: 'custom',
          message: 'Enter at least one bag quantity with chamber, floor, and row.',
          path: [],
        });
      }
    }),
  });
}

export const incomingQuantitiesSchema = createIncomingQuantitiesSchema();

export type IncomingQuantitiesValues = z.infer<typeof incomingQuantitiesSchema>;

export type IncomingQuantityRow = IncomingQuantitiesValues['quantities'][number];

export type IncomingQuantityLocation = Pick<IncomingQuantityRow, 'chamber' | 'floor' | 'row'>;

export function hasCompleteIncomingQuantityLocation(row: IncomingQuantityLocation): boolean {
  return row.chamber.trim() !== '' && row.floor.trim() !== '' && row.row.trim() !== '';
}

export function applyIncomingQuantityLocationToAll(
  rows: IncomingQuantityRow[],
  location: IncomingQuantityLocation,
): IncomingQuantityRow[] {
  return rows.map((row) => ({ ...row, ...location }));
}

export function applyIncomingPaltaiLocation(
  row: IncomingQuantityRow,
  nextLocation: IncomingQuantityLocation,
): IncomingQuantityRow {
  const currentLocation: IncomingQuantityLocation = {
    chamber: row.chamber.trim(),
    floor: row.floor.trim(),
    row: row.row.trim(),
  };

  return {
    ...row,
    previousLocation: [...(row.previousLocation ?? []), currentLocation],
    chamber: nextLocation.chamber.trim(),
    floor: nextLocation.floor.trim(),
    row: nextLocation.row.trim(),
  };
}

function createIncomingQuantityRowId(): string {
  // Unique across page loads so rows restored from a draft never collide with new rows.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `row-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultIncomingQuantities(sizes: string[] = []): IncomingQuantityRow[] {
  return sizes.map((size) => ({
    id: createIncomingQuantityRowId(),
    size,
    isExtra: false,
    qty: undefined,
    weight: undefined,
    bagType: DEFAULT_BAG_TYPE,
    chamber: '',
    floor: '',
    row: '',
    lotNumber: '',
    previousLocation: [],
  }));
}

export function createEmptyIncomingQuantityRow(): IncomingQuantityRow {
  return {
    id: createIncomingQuantityRowId(),
    size: '',
    isExtra: true,
    qty: undefined,
    weight: undefined,
    bagType: DEFAULT_BAG_TYPE,
    chamber: '',
    floor: '',
    row: '',
    lotNumber: '',
    previousLocation: [],
  };
}
