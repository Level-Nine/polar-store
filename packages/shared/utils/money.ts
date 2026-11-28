/** Format minor units (cents) as currency. */
export function formatMoney(minor: number, currency = 'USD', locale = 'en-US'): string {
  const value = (Number(minor) || 0) / 100
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value)
  } catch {
    return `${value.toFixed(2)} ${currency}`
  }
}

/** Parse a user-entered amount ("12.34") into minor units. */
export function toMinor(amount: string | number): number {
  const n = typeof amount === 'number' ? amount : Number.parseFloat(String(amount).replace(/[^0-9.-]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}
