/** Preference option ids from General settings marka format combobox. */
export const MARKA_FORMAT_ACCOUNT_NUMBER = 'Account Number';
export const MARKA_FORMAT_GATE_PASS_NUMBER = 'Gate Pass Number';
export const MARKA_FORMAT_MANUAL_PARCHI_NUMBER = 'Manual Parchi Number';

export type ResolveMarkaPrefixInput = {
  markaFormat: string | null | undefined;
  accountNumber?: number | string | null;
  manualParchiNumber?: string | null;
  nextGatePassNumber?: number | null;
};

/** Resolve the marka prefix from prefs + form/context sources. */
export function resolveMarkaPrefix({
  markaFormat,
  accountNumber,
  manualParchiNumber,
  nextGatePassNumber,
}: ResolveMarkaPrefixInput): string | null {
  if (!markaFormat) return null;

  switch (markaFormat) {
    case MARKA_FORMAT_ACCOUNT_NUMBER: {
      if (accountNumber == null || accountNumber === '') return null;
      return String(accountNumber);
    }
    case MARKA_FORMAT_MANUAL_PARCHI_NUMBER: {
      const trimmed = manualParchiNumber?.trim() ?? '';
      return trimmed.length > 0 ? trimmed : null;
    }
    case MARKA_FORMAT_GATE_PASS_NUMBER: {
      if (nextGatePassNumber == null || !Number.isFinite(nextGatePassNumber)) return null;
      return String(nextGatePassNumber);
    }
    default:
      return null;
  }
}

/** Build `{prefix}/{qty}` when both parts are usable (uppercased to match lot input). */
export function buildMarkaLotNumber(prefix: string | null | undefined, qty: number | undefined | null): string | null {
  if (!prefix || qty == null || !(qty > 0)) return null;
  return `${prefix}/${qty}`.toUpperCase();
}

/** Replace only when empty or still equal to the last auto-generated value. */
export function shouldReplaceLotNumber(current: string | null | undefined, lastAuto: string | null | undefined): boolean {
  const trimmed = current?.trim() ?? '';
  if (trimmed.length === 0) return true;
  if (!lastAuto) return false;
  return trimmed === lastAuto;
}
