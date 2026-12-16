import * as z from 'zod';
import { createIncomingQuantitiesSchema } from '@/features/incoming/schemas/incoming-quantities-schema';
import { TRUCK_NUMBER_MAX_LENGTH } from '@/lib/form-utils';

/** Records are keyed by UUID strings; only require a non-empty selection. */
export const recordId = z.string().min(1, 'Select a valid record from the list.');

export type IncomingFormSchemaConfig = {
  requireCommodity: boolean;
  requireStockFilter: boolean;
  bagSizes: string[];
  requireWeight?: boolean;
};

function commoditySchema(requireCommodity: boolean) {
  return requireCommodity ? z.string().min(1, 'Select a commodity.') : z.string();
}

function stockFilterSchema(requireStockFilter: boolean) {
  return requireStockFilter ? z.string().min(1, 'Select a stock filter.') : z.string();
}

export function createIncomingFormSchema(config: IncomingFormSchemaConfig) {
  const incomingBaseSchema = z.object({
    /** Free text; the server stores it as `manualParchiNumber`. */
    manualParchiNumber: z.string(),
    /** Farmer account id (not a farmer-person id). */
    farmerAccountId: recordId,
    commodity: commoditySchema(config.requireCommodity),
    variety: z.string().min(1, 'Select a variety.'),
    stockFilter: stockFilterSchema(config.requireStockFilter),
    /** ISO datetime from the date picker; mapped to a local `YYYY-MM-DD` on submit. */
    date: z.string().datetime('Select a valid date.'),
    truckNumber: z
      .string()
      .max(
        TRUCK_NUMBER_MAX_LENGTH,
        `Truck number must be at most ${TRUCK_NUMBER_MAX_LENGTH} characters.`,
      ),
    remarks: z.string(),
  });

  return incomingBaseSchema.extend(
    createIncomingQuantitiesSchema(config.bagSizes, {
      requireWeight: config.requireWeight ?? false,
    }).shape,
  );
}

export type IncomingFormSchema = ReturnType<typeof createIncomingFormSchema>;

export const incomingFormSchema = createIncomingFormSchema({
  requireCommodity: false,
  requireStockFilter: false,
  bagSizes: [],
  requireWeight: false,
});

export {
  incomingQuantitiesSchema,
  createDefaultIncomingQuantities,
  createEmptyIncomingQuantityRow,
  type IncomingQuantityRow,
} from '@/features/incoming/schemas/incoming-quantities-schema';
