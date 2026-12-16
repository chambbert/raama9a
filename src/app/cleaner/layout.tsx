import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { CleanerSidebar } from '@/components/cleaner/sidebar'
import { LocaleProvider } from '@/components/providers/locale-provider'
import { getLocale } from '@/lib/i18n/server'

export default async function CleanerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/login?callbackUrl=/cleaner')
  }

  if (user.role !== 'CLEANER') {
    redirect('/dashboard')
  }

  const locale = await getLocale()

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="min-h-screen bg-gray-50 lg:flex">
        <CleanerSidebar />
        {/* On phones: room for the fixed top bar above and the quick-nav bar below. */}
        <main className="flex-1 min-w-0 px-4 pt-20 pb-28 lg:p-8">
          {children}
        </main>
      </div>
    </LocaleProvider>
  )
}
