import { getCurrentUser } from '@/lib/auth'
import { loadInstructions } from '@/lib/instructions'
import { redirect } from 'next/navigation'
import { InstructionAccordionWrapper } from './instruction-accordion-wrapper'

export default async function InstructionsPage({
  searchParams,
}: {
  searchParams: Promise<{ highlight?: string }>
}) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const { highlight } = await searchParams

  const { categories, grouped, tutorialSteps } = await loadInstructions()

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs tracking-widest uppercase text-sky-600 mb-1">Apartment guide</p>
        <h1 className="font-serif-display text-3xl font-light text-stone-800 tracking-wide">Instructions</h1>
      </div>

      {categories.length === 0 ? (
        <div className="bg-white border border-stone-100 p-12 text-center">
          <p className="text-xs tracking-widest uppercase text-stone-400">No instructions yet</p>
        </div>
      ) : (
        <InstructionAccordionWrapper
          categories={categories}
          grouped={grouped}
          highlight={highlight}
          tutorialSteps={tutorialSteps}
        />
      )}
    </div>
  )
}
