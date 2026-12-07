// Smoke test for the calendar-day rules shared by the server and the public picker.
// Run with: npm run test:availability
//
// The timezone is pinned to Estonia on purpose: the picker's days are local-midnight
// Dates while stays are stored at UTC midnight, and the bug this guards against
// (arrival night shown free, checkout day shown blocked) only appears ahead of UTC.
process.env.TZ = 'Europe/Tallinn'

import assert from 'node:assert/strict'
import {
  toDateString, utcToday, isDayBlocked, rangeOverlapsBlocked, isCheckInDay, effectiveCheckOut,
  MIN_NIGHTS, nightsBetween, isCalendarDay,
} from './availability'
import { bookingSchema, adminBookingSchema } from './validation'
import { prisma } from './prisma'
import { getOccupiedRanges, hasBookingConflict } from './booking'

// Proves the timezone pin took effect — without it the string checks below prove nothing.
assert.equal(new Date(2026, 6, 10).toISOString(), '2026-07-09T21:00:00.000Z')

// What the picker does: a clicked cell is a local-midnight Date.
const picked = (y: number, m: number, d: number) => toDateString(new Date(y, m - 1, d))
// What the API returns: UTC-midnight ISO strings.
const stay = (checkIn: string, checkOut: string) => ({
  checkIn: new Date(checkIn).toISOString(),
  checkOut: new Date(checkOut).toISOString(),
})

const ranges = [stay('2026-07-10', '2026-07-12')]

// Arrival night and the night after are taken; the checkout day is free again.
assert.equal(isDayBlocked(ranges, picked(2026, 7, 9)), false, 'day before arrival is free')
assert.equal(isDayBlocked(ranges, picked(2026, 7, 10)), true, 'arrival night is blocked')
assert.equal(isDayBlocked(ranges, picked(2026, 7, 11)), true, 'second night is blocked')
assert.equal(isDayBlocked(ranges, picked(2026, 7, 12)), false, 'checkout day is free')

// Same-day turnover: a new stay may end on another guest's arrival day and start on their checkout day.
assert.equal(isCheckInDay(ranges, picked(2026, 7, 10)), true)
assert.equal(isCheckInDay(ranges, picked(2026, 7, 11)), false)
assert.equal(rangeOverlapsBlocked(ranges, picked(2026, 7, 8), picked(2026, 7, 10)), false, 'ending on arrival day is fine')
assert.equal(rangeOverlapsBlocked(ranges, picked(2026, 7, 12), picked(2026, 7, 14)), false, 'starting on checkout day is fine')
assert.equal(rangeOverlapsBlocked(ranges, picked(2026, 7, 9), picked(2026, 7, 11)), true, 'covering the arrival night conflicts')
assert.equal(rangeOverlapsBlocked(ranges, picked(2026, 7, 11), picked(2026, 7, 13)), true, 'covering the last night conflicts')

// A stay already in progress still blocks its remaining nights.
const today = utcToday(new Date('2026-07-11T09:30:00Z'))
assert.equal(today.toISOString(), '2026-07-11T00:00:00.000Z')
assert.equal(isDayBlocked(ranges, '2026-07-11'), true)

// utcToday is the UTC calendar date even when Tallinn has already rolled over.
assert.equal(utcToday(new Date('2026-07-10T22:30:00Z')).toISOString(), '2026-07-10T00:00:00.000Z')

// A visit with no check-out is ongoing: it holds tonight only, and rolls forward daily.
const started = new Date('2026-07-05')
const open = effectiveCheckOut(started, null, today)
assert.equal(open.toISOString(), '2026-07-12T00:00:00.000Z')
const openRange = [{ checkIn: started.toISOString(), checkOut: open.toISOString() }]
assert.equal(isDayBlocked(openRange, '2026-07-11'), true, 'tonight is held')
assert.equal(isDayBlocked(openRange, '2026-07-12'), false, 'tomorrow night is not')
// One that has not started yet holds its first night.
assert.equal(effectiveCheckOut(new Date('2026-07-20'), null, today).toISOString(), '2026-07-21T00:00:00.000Z')
// A real check-out date is returned untouched.
const real = new Date('2026-07-08')
assert.equal(effectiveCheckOut(started, real, today), real)

console.log('PASS: calendar-day rules')

// Minimum stay: counted in nights between two picked days, across month ends and DST changes.
assert.equal(MIN_NIGHTS, 2)
assert.equal(nightsBetween(picked(2026, 7, 10), picked(2026, 7, 11)), 1)
assert.equal(nightsBetween(picked(2026, 7, 10), picked(2026, 7, 12)), 2)
assert.equal(nightsBetween(picked(2026, 7, 31), picked(2026, 8, 2)), 2, 'month boundary')
assert.equal(nightsBetween(picked(2027, 3, 27), picked(2027, 3, 29)), 2, 'clocks go forward on 28 Mar 2027')
assert.equal(nightsBetween(picked(2026, 10, 24), picked(2026, 10, 26)), 2, 'clocks go back on 25 Oct 2026')

// Booking dates must be real calendar days, nothing with a time attached.
assert.equal(isCalendarDay('2026-07-10'), true)
for (const bad of ['', '2026-7-10', '2026-13-45', '2026-02-30', '2026-07-10T00:00:00', '10.07.2026', 'tomorrow']) {
  assert.equal(isCalendarDay(bad), false, `"${bad}" must be rejected`)
}
const request = {
  apartmentId: 'a', guestName: 'Test Guest', guestEmail: 'guest@example.invalid',
  checkIn: '2026-07-10', checkOut: '2026-07-12', adults: 2,
  visitors: [{ name: 'Test Guest', birthdate: '1990-01-01' }],
}
assert.equal(bookingSchema.safeParse(request).success, true)
assert.equal(bookingSchema.safeParse({ ...request, checkOut: '2026-07-12T10:00:00' }).success, false)
assert.equal(bookingSchema.safeParse({ ...request, checkIn: 'garbage' }).success, false)
assert.equal(adminBookingSchema.safeParse({ ...request, visitors: [] }).success, true, 'admin form sends no visitors')
console.log('PASS: minimum stay and date validation')

// --- The query behind the public calendar and the conflict check, against the real schema ---
const TAG = 'availability-smoke'
const utcDay = (offset: number) => new Date(utcToday().getTime() + offset * 24 * 60 * 60 * 1000)

async function cleanup() {
  // Bookings and visits go with the apartment (onDelete: Cascade).
  await prisma.apartment.deleteMany({ where: { name: TAG } })
  await prisma.user.deleteMany({ where: { email: { startsWith: TAG } } })
}

async function main() {
  try {
    await cleanup() // in case an interrupted run left rows behind
    const apartment = await prisma.apartment.create({ data: { name: TAG, address: 'Rääma 9a' } })
    const user = await prisma.user.create({
      data: { email: `${TAG}@example.invalid`, password: 'not-a-real-hash', name: TAG, role: 'CLIENT' },
    })
    const visit = (checkIn: Date, checkOut: Date | null) =>
      prisma.visit.create({ data: { userId: user.id, apartmentId: apartment.id, checkIn, checkOut } })
    const booking = (checkIn: Date, checkOut: Date, status: string) =>
      prisma.booking.create({
        data: { apartmentId: apartment.id, guestName: TAG, guestEmail: `${TAG}@example.invalid`, checkIn, checkOut, status },
      })

    await visit(utcDay(-1), utcDay(2))               // in progress: started yesterday
    await visit(utcDay(-20), utcDay(-15))            // long gone
    await booking(utcDay(10), utcDay(13), 'CONFIRMED')
    await booking(utcDay(20), utcDay(22), 'PENDING') // a request, not yet a stay

    const days = (await getOccupiedRanges(apartment.id, utcToday()))
      .map((r) => `${r.checkIn.toISOString().slice(0, 10)}..${r.checkOut.toISOString().slice(0, 10)}`)
      .sort()
    const iso = (offset: number) => utcDay(offset).toISOString().slice(0, 10)
    assert.deepEqual(days, [`${iso(-1)}..${iso(2)}`, `${iso(10)}..${iso(13)}`].sort())
    console.log('PASS: an in-progress visit stays on the public calendar; past and pending stays do not')

    assert.equal(await hasBookingConflict(apartment.id, utcDay(0), utcDay(2)), true)
    assert.equal(await hasBookingConflict(apartment.id, utcDay(2), utcDay(4)), false, 'checkout day is bookable')
    assert.equal(await hasBookingConflict(apartment.id, utcDay(8), utcDay(10)), false, 'may end on an arrival day')
    assert.equal(await hasBookingConflict(apartment.id, utcDay(12), utcDay(14)), true)
    assert.equal(await hasBookingConflict(apartment.id, utcDay(20), utcDay(22)), false, 'pending requests do not block')
    console.log('PASS: conflict check honours half-open ranges')

    // A visit with no check-out used to block nothing at all.
    await visit(utcDay(4), null)
    assert.equal(await hasBookingConflict(apartment.id, utcDay(4), utcDay(6)), true)
    assert.equal(await hasBookingConflict(apartment.id, utcDay(5), utcDay(7)), false)
    console.log('PASS: a visit without a check-out date holds its night')

    console.log('\nAll availability smoke tests passed.')
  } finally {
    await cleanup()
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err)
  process.exit(1)
})
