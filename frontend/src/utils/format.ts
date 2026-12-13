export function formatPrice(price: number, locale?: string, currency?: string): string {
  return new Intl.NumberFormat(locale ?? 'en-IN', {
    style: 'currency',
    currency: currency ?? 'INR',
  }).format(price)
}
