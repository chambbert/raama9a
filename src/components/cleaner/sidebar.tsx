'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { cn } from '@/lib/utils'
import { ClipboardList, Key, Book, LogOut, User } from 'lucide-react'

const cleanerNavItems = [
  { href: '/cleaner', label: 'Tasks', icon: ClipboardList },
  { href: '/cleaner/key-codes', label: 'Key Codes', icon: Key },
  { href: '/cleaner/instructions', label: 'Instructions', icon: Book },
]

// "Tasks" also covers the task detail pages (/cleaner/<visitId>), so it is active whenever
// none of the other sections is.
function isActive(pathname: string, href: string): boolean {
  if (href !== '/cleaner') return pathname === href || pathname.startsWith(href + '/')
  return !cleanerNavItems.some((item) => item.href !== '/cleaner' && isActive(pathname, item.href))
}

export function CleanerSidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()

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
          <p className="text-xs text-gray-400 mt-1">Cleaner Portal</p>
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
          {cleanerNavItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                isActive(pathname, href) ? 'bg-green-50 text-green-600' : 'text-gray-600 hover:bg-gray-100'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Phone: top bar */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 bg-white border-b flex items-center justify-between px-4">
        <div className="min-w-0">
          <p className="font-bold text-green-600 leading-tight">StayHost</p>
          <p className="text-xs text-gray-500 truncate">{user?.name}</p>
        </div>
        <button
          onClick={handleLogout}
          aria-label="Logout"
          className="h-11 w-11 -mr-2 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
        >
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      {/* Phone: quick-nav bar */}
      <nav
        aria-label="Cleaner sections"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t flex pb-[env(safe-area-inset-bottom)]"
      >
        {cleanerNavItems.map(({ href, label, icon: Icon }) => {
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
              <span className="text-[11px] font-medium">{label}</span>
            </Link>
          )
        })}
      </nav>
    </>
  )
}
