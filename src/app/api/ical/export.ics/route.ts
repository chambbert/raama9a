import { NextRequest, NextResponse } from 'next/server'
import { getOccupiedRanges } from '@/lib/booking'
import { utcToday } from '@/lib/availability'
import { serializeIcs } from '@/lib/ical'
import { getOnlyApartmentId, secretMatches } from '@/lib/ical-sync'

export const dynamic = 'force-dynamic'

// The calendar Airbnb imports from us: our own occupied dates, nothing else.
// Calendar importers cannot send headers, so the secret has to ride in the URL.
export async function GET(request: NextRequest) {
  try {
    const token = new URL(request.url).searchParams.get('token')
    // 404 rather than 401: without the token this URL should not look like anything.
    if (!secretMatches(token, process.env.ICAL_EXPORT_TOKEN)) {
      return new NextResponse('Not found', { status: 404 })
    }

    const apartmentId = await getOnlyApartmentId()
    if (!apartmentId) throw new Error('expected exactly one apartment')

    const ranges = await getOccupiedRanges(apartmentId, utcToday())
    // Imported Airbnb blocks stay out, or Airbnb would get its own reservations back.
    const body = serializeIcs(ranges.filter((r) => r.source === 'local'), new Date())

    return new NextResponse(body, {
      headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('[ical-export] could not build the calendar', error)
    return new NextResponse('An error occurred', { status: 500 })
  }
}
