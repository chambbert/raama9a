'use client'

import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { LOCALES, LOCALE_COOKIE, type Locale } from '@/lib/i18n'
import { useLocale, useT } from '@/components/providers/locale-provider'

// ET / EN toggle. The choice is kept in a cookie for a year, so it survives logout and is
// already known when the server renders the next page.
export function LanguageSwitch({ variant = 'light', className }: { variant?: 'light' | 'dark'; className?: string }) {
  const router = useRouter()
  const locale = useLocale()
  const t = useT()

  const choose = (next: Locale) => {
    if (next === locale) return
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    router.refresh()
  }

  const dark = variant === 'dark'
  return (
    <div role="group" aria-label={t.shared.language} className={cn('inline-flex rounded-md border text-xs font-medium overflow-hidden', dark ? 'border-stone-700' : 'border-gray-200', className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => choose(l)}
          aria-pressed={l === locale}
          lang={l}
          className={cn(
            'min-h-9 min-w-10 px-2 uppercase transition-colors',
            l === locale
              ? dark ? 'bg-stone-100 text-stone-900' : 'bg-gray-900 text-white'
              : dark ? 'text-stone-400 hover:text-white' : 'text-gray-500 hover:bg-gray-100'
          )}
        >
          {l}
        </button>
      ))}
    </div>
  )
}
