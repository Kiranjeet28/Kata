export function formatPrice(price: number, locale?: string, currency?: string): string {
  const options: Intl.NumberFormatOptions = currency
    ? { style: 'currency', currency }
    : { maximumFractionDigits: 20 }
  return new Intl.NumberFormat(locale, options).format(price)
}
