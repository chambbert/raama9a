import { prisma } from './prisma'

type InstructionItem = {
  id: string
  title: string
  content: string
  category: string
  imageUrl: string | null
  isTutorial: boolean
}

// The cleaner only needs to know how to get in; the rest of the guide is for guests.
// Matches the category name the admin types under Admin -> Instructions.
export const CLEANER_INSTRUCTION_CATEGORY = 'Entry'

// Everything the instructions accordion needs, for the guest and the cleaner page alike.
// Instructions are global (not tied to a visit); pass a category to show just that one.
export async function loadInstructions(category?: string) {
  const [instructions, tutorialSteps] = await Promise.all([
    prisma.instruction.findMany({
      where: { category },
      orderBy: [{ category: 'asc' }, { order: 'asc' }],
    }),
    prisma.instruction.findMany({
      where: { isTutorial: true, category },
      orderBy: { tutorialOrder: 'asc' },
      select: { id: true, title: true, content: true, imageUrl: true, imageUrls: true, tutorialOrder: true },
    }),
  ])

  const grouped: Record<string, InstructionItem[]> = {}
  for (const i of instructions) {
    ;(grouped[i.category] ??= []).push({
      id: i.id,
      title: i.title,
      content: i.content,
      category: i.category,
      imageUrl: i.imageUrl,
      isTutorial: i.isTutorial,
    })
  }

  return {
    categories: Object.keys(grouped),
    grouped,
    tutorialSteps: tutorialSteps.map((s) => ({
      ...s,
      imageUrls: s.imageUrls ? (JSON.parse(s.imageUrls) as string[]) : null,
    })),
  }
}
