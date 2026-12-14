import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/auth'
import { utcToday } from '@/lib/availability'
import { AIRBNB, syncAirbnb } from '@/lib/ical-sync'

export const dynamic = 'force-dynamic'

function authError(error: unknown) {
  if (error instanceof Error && error.message === 'Forbidden') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  if (error instanceof Error && error.message === 'Unauthorized') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return null
}

// Imported Airbnb blocks and the state of the import, for the admin calendar and booking list.
export async function GET() {
  try {
    await requireAdmin()

    const [blocks, sync] = await Promise.all([
      prisma.externalBlock.findMany({
        where: { checkOut: { gte: utcToday() } },
        select: { id: true, source: true, summary: true, checkIn: true, checkOut: true, apartment: { select: { name: true } } },
        orderBy: { checkIn: 'asc' },
      }),
      prisma.icalSync.findUnique({ where: { source: AIRBNB } }),
    ])

    return NextResponse.json({ blocks, sync, configured: !!process.env.AIRBNB_ICAL_URL })
  } catch (error) {
    const denied = authError(error)
    if (denied) return denied
    console.error('[admin-ical] could not load external blocks', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}

// "Sync now" button.
export async function POST() {
  try {
    await requireAdmin()

    const result = await syncAirbnb()
    // `error` here is one of our own categories ("HTTP 503"), not exception text.
    if (!result.ok) return NextResponse.json({ error: `Airbnb sync failed: ${result.error}` }, { status: 502 })
    return NextResponse.json(result)
  } catch (error) {
    const denied = authError(error)
    if (denied) return denied
    console.error('[admin-ical] manual sync failed', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}
