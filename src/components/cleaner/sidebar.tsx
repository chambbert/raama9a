'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { cn } from '@/lib/utils'
import { ClipboardList, Key, Book, LogOut, User } from 'lucide-react'
import { useT } from '@/components/providers/locale-provider'
import { LanguageSwitch } from '@/components/language-switch'

const cleanerNavItems = [
  { href: '/cleaner', key: 'tasks', icon: ClipboardList },
  { href: '/cleaner/key-codes', key: 'keyCodes', icon: Key },
  { href: '/cleaner/instructions', key: 'instructions', icon: Book },
] as const

// "Tasks" also covers the task detail pages (/cleaner/<visitId>), so it is active whenever
// none of the other sections is.
function isActive(pathname: string, href: string): boolean {
  if (href !== '/cleaner') return pathname === href || pathname.startsWith(href + '/')
  return !cleanerNavItems.some((item) => item.href !== '/cleaner' && isActive(pathname, item.href))
}

export function CleanerSidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const t = useT()

  const handleLogout = async () => {
    await logout()
    window.location.href = '/'
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 min-h-screen bg-white border-r flex-shrink-0">
        <div className="p-6 border-b">
          <Link href="/" className="text-xl font-bold text-green-600">
            StayHost
          </Link>
          <p className="text-xs text-gray-400 mt-1">{t.cleaner.nav.portal}</p>
        </div>

        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <User className="h-5 w-5 text-green-600" />
            </div>
            <div className="overflow-hidden">
              <p className="font-medium truncate">{user?.name}</p>
              <p className="text-sm text-gray-500 truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {cleanerNavItems.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                isActive(pathname, href) ? 'bg-green-50 text-green-600' : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{t.cleaner.nav[key]}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t space-y-3">
          <LanguageSwitch className="ml-4" />
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span>{t.cleaner.nav.logout}</span>
          </button>
        </div>
      </aside>

      {/* Phone: top bar */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 bg-white border-b flex items-center justify-between px-4">
        <div className="min-w-0">
          <p className="font-bold text-green-600 leading-tight">StayHost</p>
          <p className="text-xs text-gray-500 truncate">{user?.name}</p>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <LanguageSwitch />
          <button
            onClick={handleLogout}
            aria-label={t.cleaner.nav.logout}
            className="h-11 w-11 -mr-2 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Phone: quick-nav bar */}
      <nav
        aria-label={t.cleaner.nav.sections}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t flex pb-[env(safe-area-inset-bottom)]"
      >
        {cleanerNavItems.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex-1 min-h-[56px] flex flex-col items-center justify-center gap-1 transition-colors',
                active ? 'text-green-600' : 'text-gray-500 hover:text-gray-800'
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-medium">{t.cleaner.nav[key]}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
