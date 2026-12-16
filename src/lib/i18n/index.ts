// Two-language support (English / Estonian) for the guest and cleaner apps.
// Pure module: no next/headers, no React — usable from server and client code alike.
// The public landing page and the admin panel are not translated and do not use this.
import { shared } from './shared'
import { cleaner } from './cleaner'
import { guest } from './guest'

export type Locale = 'en' | 'et'
export const LOCALES: Locale[] = ['et', 'en']
export const LOCALE_COOKIE = 'lang'

export const dictionaries = {
  en: { shared: shared.en, cleaner: cleaner.en, guest: guest.en },
  et: { shared: shared.et, cleaner: cleaner.et, guest: guest.et },
}
export type Dict = typeof dictionaries.en

function isLocale(v: string | null | undefined): v is Locale {
  return v === 'en' || v === 'et'
}

// An explicit choice (the cookie the switch sets) wins. Without one, a device whose first
// preferred language is Estonian gets Estonian; everyone else — foreign guests — gets English.
export function resolveLocale(cookieValue?: string | null, acceptLanguage?: string | null): Locale {
  if (isLocale(cookieValue)) return cookieValue
  const first = (acceptLanguage ?? '').split(',')[0].trim().toLowerCase()
  return first === 'et' || first.startsWith('et-') ? 'et' : 'en'
}

// "{done}/{total} done" + { done: 1, total: 2 } -> "1/2 done"
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key) => (key in values ? String(values[key]) : whole))
}

// Stays are stored as UTC midnight, so format in UTC — otherwise the day shifts with the
// viewer's timezone.
export function formatDate(date: Date | string, locale: Locale): string {
  return new Date(date).toLocaleDateString(locale === 'et' ? 'et-EE' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

// API routes answer in English. Known messages are translated here; an unknown one is shown
// as the server sent it rather than hidden.
export function translateError(message: string, locale: Locale): string {
  if (locale === 'en') return message
  const d = dictionaries.et
  return d.shared.errors[message] ?? d.cleaner.errors[message] ?? d.guest.errors[message] ?? message
}
