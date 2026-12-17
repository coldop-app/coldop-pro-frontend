import type { DebitCreditSide } from '@/features/finances/types';

const inrCurrencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const amountFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(amount: number): string {
  return inrCurrencyFormatter.format(amount);
}

/** Plain grouped amount without the ₹ symbol, for dense report tables. */
export function formatAmount(amount: number): string {
  return amountFormatter.format(amount);
}

export function sideSuffix(side: DebitCreditSide): 'Dr' | 'Cr' {
  return side === 'debit' ? 'Dr' : 'Cr';
}

/** Absolute balance with its Dr/Cr side; zero balances carry no side. */
export function formatBalance(
  amount: number,
  side: DebitCreditSide,
  format: (value: number) => string = formatInr,
): string {
  const value = format(Math.abs(amount));
  return amount === 0 ? value : `${value} ${sideSuffix(side)}`;
}
