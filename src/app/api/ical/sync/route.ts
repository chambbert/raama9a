import { NextRequest, NextResponse } from 'next/server'
import { secretMatches, syncAirbnb } from '@/lib/ical-sync'

export const dynamic = 'force-dynamic'

// Called by a cron job on the server every few minutes. A failed sync answers 502
// so `curl -f` exits non-zero and the failure shows up in the cron log too.
export async function POST(request: NextRequest) {
  try {
    const bearer = request.headers.get('authorization')?.replace(/^Bearer /, '')
    if (!secretMatches(bearer, process.env.ICAL_SYNC_SECRET)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const result = await syncAirbnb()
    if (!result.ok) return NextResponse.json({ error: 'Sync failed' }, { status: 502 })
    return NextResponse.json(result)
  } catch (error) {
    console.error('[ical-sync] sync endpoint failed', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}
