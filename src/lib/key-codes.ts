import { prisma } from './prisma'
import { findActiveVisit } from './visits'

// The door codes a logged-in user may see right now — the one rule behind both the guest
// and the cleaner key-code pages.
//  - A cleaner sees every currently valid code, whether or not a visit is assigned to them:
//    Airbnb stays never become a Visit here, so tying codes to an assignment would lock the
//    cleaner out after an Airbnb guest. Access ends when the cleaner account is removed.
//  - Everyone else sees the codes of the apartment they are staying in (findActiveVisit).
export async function findKeyCodesFor(user: { id: string; role: string }) {
  let apartmentId: string | undefined
  if (user.role !== 'CLEANER') {
    const visit = await findActiveVisit(user.id)
    if (!visit) return { keyCodes: [], hasStay: false }
    apartmentId = visit.apartmentId
  }

  const now = new Date()
  const keyCodes = await prisma.keyCode.findMany({
    where: {
      apartmentId,
      AND: [
        { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
        { OR: [{ validTo: null }, { validTo: { gte: now } }] },
      ],
    },
    include: { apartment: true },
    orderBy: { createdAt: 'asc' },
  })
  return { keyCodes, hasStay: true }
}
