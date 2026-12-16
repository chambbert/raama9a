import { LocaleProvider } from '@/components/providers/locale-provider'
import { getLocale } from '@/lib/i18n/server'

// The login page is a client component; this layout hands it the language the server resolved.
export default async function LoginLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale}>{children}</div>
    </LocaleProvider>
  )
}
