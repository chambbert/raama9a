import { CLEANER_INSTRUCTION_CATEGORY, loadInstructions } from '@/lib/instructions'
import { InstructionAccordionWrapper } from '@/app/dashboard/instructions/instruction-accordion-wrapper'

// The entry section of the guest guide — the only part a cleaner needs. Nothing here is
// secret (any logged-in user may read the guide), so the layout's role check is enough.
export default async function CleanerInstructionsPage() {
  const { categories, grouped, tutorialSteps } = await loadInstructions(CLEANER_INSTRUCTION_CATEGORY)

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Instructions</h1>
        <p className="text-gray-500">How to get into the apartment</p>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-lg border bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No entry instructions yet.</p>
        </div>
      ) : (
        <InstructionAccordionWrapper categories={categories} grouped={grouped} tutorialSteps={tutorialSteps} />
      )}
    </div>
  )
}
