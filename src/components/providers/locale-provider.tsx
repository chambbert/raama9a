'use client'

import { createContext, useContext } from 'react'
import { dictionaries, type Locale } from '@/lib/i18n'

const LocaleContext = createContext<Locale>('en')

// Mounted by the dashboard, cleaner and login layouts with the locale the server resolved,
// so server- and client-rendered text on a page always agree.
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLocale(): Locale {
  return useContext(LocaleContext)
}

export function useT() {
  return dictionaries[useContext(LocaleContext)]
}
