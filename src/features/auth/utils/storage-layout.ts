import type { StorageLayoutChamber } from '../types';

export function hasStorageLayout(layout: StorageLayoutChamber[] | null | undefined): boolean {
  return (layout?.length ?? 0) > 0;
}

export function getStorageLayoutChambers(
  layout: StorageLayoutChamber[] | null | undefined,
): string[] {
  if (!layout?.length) return [];
  return layout.map((chamber) => chamber.name);
}

export function getStorageLayoutFloors(
  layout: StorageLayoutChamber[] | null | undefined,
  chamberName: string,
): string[] {
  if (!layout?.length || !chamberName) return [];

  const chamber = layout.find((item) => item.name === chamberName);
  if (!chamber) return [];

  return chamber.floors.map((floor) => floor.name);
}

/** Ensure a legacy/free-text value still appears in Select options. */
export function withLegacyOption(options: string[], value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed || options.includes(trimmed)) return options;
  return [...options, trimmed];
}
