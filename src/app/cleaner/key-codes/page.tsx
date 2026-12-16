import { redirect } from 'next/navigation'
import { Lock } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { findKeyCodesFor } from '@/lib/key-codes'
import { KeyCodeCard } from '@/components/dashboard/key-code-card'
import { getDict } from '@/lib/i18n/server'

export default async function CleanerKeyCodesPage() {
  // Checked here as well as in the layout: this page hands out door codes, so it does not
  // rely on another file to keep non-cleaners away.
  const user = await getCurrentUser()
  if (!user) redirect('/login?callbackUrl=/cleaner/key-codes')
  if (user.role !== 'CLEANER') redirect('/dashboard')

  const { keyCodes } = await findKeyCodesFor(user)
  const { t } = await getDict()

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t.cleaner.keyCodesTitle}</h1>
        <p className="text-gray-500">{t.cleaner.keyCodesSubtitle}</p>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
        <Lock className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-amber-800">{t.cleaner.keyCodesConfidential}</p>
      </div>

      {keyCodes.length === 0 ? (
        <div className="rounded-lg border bg-white p-10 text-center">
          <p className="font-medium text-gray-900 mb-1">{t.cleaner.keyCodesEmptyTitle}</p>
          <p className="text-sm text-gray-500">{t.cleaner.keyCodesEmptyText}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {keyCodes.map((keyCode, index) => (
            <KeyCodeCard
              key={keyCode.id}
              id={keyCode.id}
              description={keyCode.description}
              code={keyCode.code}
              apartmentName={keyCode.apartment?.name}
              index={index}
            />
          ))}
        </div>
      )}
    </div>
  )
}
