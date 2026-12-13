const defaultPriceFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })
const eventDateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function formatPrice(price: number, locale?: string, currency?: string): string {
  if (locale === undefined && currency === undefined) return defaultPriceFormatter.format(price)

  return new Intl.NumberFormat(locale ?? 'en-IN', {
    style: 'currency',
    currency: currency ?? 'INR',
  }).format(price)
}

export function formatDateTime(dateTime: string): string {
  const timestamp = Date.parse(dateTime)
  return Number.isFinite(timestamp) ? eventDateFormatter.format(timestamp) : 'Invalid Date'
}
