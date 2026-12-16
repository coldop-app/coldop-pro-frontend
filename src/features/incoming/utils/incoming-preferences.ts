import type { ComboboxOption } from '@/components/searchable-option-combobox';
import { createDefaultIncomingQuantities } from '@/features/incoming/schemas/incoming-quantities-schema';
import type {
  ColdStoragePreferences,
  Commodity,
  CommoditySize,
  StockFilterOption,
} from '@/features/settings/types';

export function toComboboxOptions(
  items: Array<{ id: string; name?: string | null; label?: string | null }>,
): ComboboxOption[] {
  return items.map((item) => ({
    id: item.id,
    label: (item.label ?? item.name ?? item.id).trim() || item.id,
  }));
}

export function getDefaultCommodityId(commodities: Commodity[]): string {
  return commodities.length === 1 ? commodities[0].id : '';
}

export function getCommodityById(
  commodities: Commodity[],
  commodityId: string,
): Commodity | undefined {
  return commodities.find((commodity) => commodity.id === commodityId);
}

export function shouldShowCommoditySelect(commodities: Commodity[]): boolean {
  return commodities.length > 1;
}

export function shouldShowStockFilter(
  preferences: Pick<ColdStoragePreferences, 'stockFilterEnabled' | 'stockFilterOptions'> | null,
): boolean {
  if (!preferences?.stockFilterEnabled) return false;
  return preferences.stockFilterOptions.some((option) => option.active);
}

export function activeStockFilterOptions(options: StockFilterOption[]): StockFilterOption[] {
  return options.filter((option) => option.active);
}

export function getActiveSizesForCommodity(commodity: Commodity | undefined): CommoditySize[] {
  return (commodity?.sizes ?? []).filter((size) => size.active);
}

export function getBagSizeIdsForCommodity(commodity: Commodity | undefined): string[] {
  return getActiveSizesForCommodity(commodity).map((size) => size.id);
}

export function createQuantitiesForSizeIds(sizeIds: string[]) {
  return createDefaultIncomingQuantities(sizeIds);
}

export function buildIncomingFormSchemaConfig(
  commodities: Commodity[],
  selectedCommodityId: string,
  preferences: Pick<ColdStoragePreferences, 'stockFilterEnabled' | 'stockFilterOptions'> | null,
) {
  const selectedCommodity = getCommodityById(commodities, selectedCommodityId);
  const bagSizes = getBagSizeIdsForCommodity(selectedCommodity);

  return {
    requireCommodity: commodities.length > 0,
    requireStockFilter: shouldShowStockFilter(preferences),
    bagSizes,
  };
}

export function resolveLabel(options: ComboboxOption[], id: string): string {
  return options.find((option) => option.id === id)?.label ?? id;
}
