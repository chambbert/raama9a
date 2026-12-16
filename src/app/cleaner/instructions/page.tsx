import { loadInstructions } from '@/lib/instructions'
import { InstructionAccordionWrapper } from '@/app/dashboard/instructions/instruction-accordion-wrapper'

// The same apartment guide guests see. Any logged-in user may read it, so the cleaner
// layout's role check is all the gating this page needs.
export default async function CleanerInstructionsPage() {
  const { categories, grouped, tutorialSteps } = await loadInstructions()

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Instructions</h1>
        <p className="text-gray-500">How things work in the apartment</p>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-lg border bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No instructions yet.</p>
        </div>
      ) : (
        <InstructionAccordionWrapper categories={categories} grouped={grouped} tutorialSteps={tutorialSteps} />
      )}
    </div>
  )
}
