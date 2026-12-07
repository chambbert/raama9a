// Imports another channel's iCal feed into ExternalBlock, so its reservations block
// dates here. The feed URL and the two secrets come from the environment only.
import { createHash, timingSafeEqual } from 'crypto'
import { prisma } from '@/lib/prisma'
import { parseIcs, IcsParseError } from '@/lib/ical'

export const AIRBNB = 'AIRBNB'

export type SyncResult = { ok: true; count: number } | { ok: false; error: string }

// Constant-time comparison for the export token and the cron secret. An unset
// secret never matches, so a missing env value closes the endpoint rather than opening it.
export function secretMatches(given: string | null | undefined, expected: string | undefined): boolean {
  if (!given || !expected) return false
  const digest = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(given), digest(expected))
}

// The site has one apartment; sync and export both need to know which one it is.
// ponytail: one apartment; add a per-apartment feed URL column if a second is listed.
export async function getOnlyApartmentId(): Promise<string | null> {
  const apartments = await prisma.apartment.findMany({ select: { id: true }, take: 2 })
  return apartments.length === 1 ? apartments[0].id : null
}

// Records the failure and leaves the stored blocks exactly as they were: a feed we
// could not read tells us nothing about which nights are free.
async function fail(source: string, error: string, cause?: unknown): Promise<SyncResult> {
  console.error(`[ical-sync] ${source} sync failed: ${error}`, cause ?? '')
  const now = new Date()
  await prisma.icalSync.upsert({
    where: { source },
    create: { source, lastAttemptAt: now, lastError: error },
    update: { lastAttemptAt: now, lastError: error },
  })
  return { ok: false, error }
}

export async function syncExternalCalendar(apartmentId: string, source: string, url: string): Promise<SyncResult> {
  let text: string
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: { 'User-Agent': 'calendar-sync' },
    })
    if (!res.ok) return fail(source, `HTTP ${res.status}`)
    text = await res.text()
  } catch (err) {
    return fail(source, 'feed unreachable', err)
  }

  let events
  try {
    events = parseIcs(text)
  } catch (err) {
    if (err instanceof IcsParseError) return fail(source, err.message, err)
    throw err
  }

  const now = new Date()
  await prisma.$transaction([
    prisma.externalBlock.deleteMany({ where: { source } }),
    prisma.externalBlock.createMany({
      data: events.map((e) => ({
        apartmentId, source, uid: e.uid, summary: e.summary, checkIn: e.checkIn, checkOut: e.checkOut,
      })),
    }),
    prisma.icalSync.upsert({
      where: { source },
      create: { source, lastAttemptAt: now, lastSuccessAt: now, lastError: null },
      update: { lastAttemptAt: now, lastSuccessAt: now, lastError: null },
    }),
  ])
  return { ok: true, count: events.length }
}

export async function syncAirbnb(): Promise<SyncResult> {
  const url = process.env.AIRBNB_ICAL_URL
  if (!url) return fail(AIRBNB, 'not configured')
  const apartmentId = await getOnlyApartmentId()
  if (!apartmentId) return fail(AIRBNB, 'expected exactly one apartment')
  return syncExternalCalendar(apartmentId, AIRBNB, url)
}
