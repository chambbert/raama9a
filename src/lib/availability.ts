// Pure date-range rules shared by the server (booking.ts, availability route) and
// the public date picker. No prisma/crypto imports, so client components can use it.
//
// A calendar day is a YYYY-MM-DD string; stays are half-open [checkIn, checkOut):
// the checkout day itself is free for the next guest. Comparing strings instead of
// Date objects is deliberate — the picker holds local-midnight Dates while the
// server stores UTC midnight, and comparing those two directly shifts every stay
// by one day for browsers ahead of UTC (Estonia).

export type StayRange = { checkIn: string; checkOut: string } // YYYY-MM-DD or full ISO

const DAY_MS = 24 * 60 * 60 * 1000
const day = (s: string) => s.slice(0, 10)

// d is a local-midnight Date representing a picked calendar day — read its
// local Y/M/D components, not toISOString(), which converts to UTC and
// shifts the date back a day in timezones ahead of UTC (e.g. Estonia).
export function toDateString(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

// Today's calendar date as a UTC-midnight Date, matching how stays are stored.
export function utcToday(now: Date = new Date()): Date {
  return new Date(now.toISOString().slice(0, 10))
}

export function isDayBlocked(ranges: StayRange[], d: string): boolean {
  return ranges.some((r) => day(r.checkIn) <= d && d < day(r.checkOut))
}

export function rangeOverlapsBlocked(ranges: StayRange[], from: string, to: string): boolean {
  return ranges.some((r) => from < day(r.checkOut) && to > day(r.checkIn))
}

export function isCheckInDay(ranges: StayRange[], d: string): boolean {
  return ranges.some((r) => day(r.checkIn) === d)
}

// A visit without a check-out date is an ongoing stay (the admin dashboard and
// findActiveVisit already read it that way). It occupies tonight and rolls forward
// a day at a time, without blocking the far future.
export function effectiveCheckOut(checkIn: Date, checkOut: Date | null, today: Date): Date {
  if (checkOut) return checkOut
  return new Date(Math.max(checkIn.getTime(), today.getTime()) + DAY_MS)
}
