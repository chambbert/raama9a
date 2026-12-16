import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { ParnuBackground } from '@/components/dashboard/parnu-background'
import { LocaleProvider } from '@/components/providers/locale-provider'
import { getLocale } from '@/lib/i18n/server'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="min-h-screen bg-stone-50 lg:flex">
        <ParnuBackground />
        <DashboardSidebar />
        {/* top padding on mobile for header, bottom padding for bottom nav */}
        <main className="relative z-10 flex-1 px-5 py-6 pt-20 pb-28 lg:pt-8 lg:pb-12 lg:px-10 max-w-4xl">
          {children}
        </main>
      </div>
    </LocaleProvider>
  )
}
