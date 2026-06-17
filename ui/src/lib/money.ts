/**
 * Money is integer cents on the wire (mirrors the PHP Support\Money / Pricing
 * helpers). Format only at the display edge; parse user input back to cents.
 */

export function centsToDecimal(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents || 0));
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, '0');
  return `${sign}${whole}.${frac}`;
}

export function decimalToCents(value: string | number): number {
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function formatMoney(cents: number, symbol = '$'): string {
  return `${symbol}${centsToDecimal(cents)}`;
}

/**
 * Deposit payable in cents — mirrors PHP Pricing::deposit so the customer-facing
 * preview always matches what the server actually charges.
 */
export function depositCents(priceCents: number, depositType: string | undefined, depositValue: number): number {
  if (!priceCents || priceCents <= 0) return 0;
  if (depositType === 'percent') {
    const pct = Math.max(0, Math.min(100, depositValue || 0));
    return Math.round((priceCents * pct) / 100);
  }
  if (depositType === 'fixed') {
    return Math.max(0, Math.min(depositValue || 0, priceCents));
  }
  return 0;
}
