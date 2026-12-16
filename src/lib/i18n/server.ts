import { cookies, headers } from 'next/headers'
import { dictionaries, LOCALE_COOKIE, resolveLocale, type Locale } from './index'

// For server components and layouts. Client components use useT() from the locale provider.
export async function getLocale(): Promise<Locale> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()])
  return resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value, headerList.get('accept-language'))
}

export async function getDict() {
  const locale = await getLocale()
  return { locale, t: dictionaries[locale] }
}
