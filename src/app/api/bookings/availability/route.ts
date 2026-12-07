import { NextRequest, NextResponse } from 'next/server'
import { getOccupiedRanges } from '@/lib/booking'
import { utcToday } from '@/lib/availability'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const apartmentId = searchParams.get('apartmentId')

    if (!apartmentId) {
      return NextResponse.json({ error: 'apartmentId is required' }, { status: 400 })
    }

    const ranges = await getOccupiedRanges(apartmentId, utcToday())
    const blockedRanges = ranges.map((r) => ({
      checkIn: r.checkIn.toISOString(),
      checkOut: r.checkOut.toISOString(),
    }))

    return NextResponse.json({ blockedRanges })
  } catch (error) {
    console.error('[availability] failed to load occupied ranges', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}
