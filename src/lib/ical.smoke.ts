// Smoke test for the Airbnb calendar sync: reading its feed, writing ours, and what
// happens to stored blocks when the feed misbehaves.
// Run with: npm run test:ical
//
// Estonia's timezone is pinned so that any accidental use of local time in the date
// conversion shows up as an off-by-one here rather than as a double booking in July.
process.env.TZ = 'Europe/Tallinn'

import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { parseIcs, serializeIcs, IcsParseError } from './ical'
import { syncExternalCalendar, secretMatches } from './ical-sync'
import { getOccupiedRanges, hasBookingConflict } from './booking'
import { utcToday } from './availability'
import { prisma } from './prisma'

// Shaped like Airbnb's export: CRLF, all-day events, a folded DESCRIPTION, both SUMMARY variants.
const AIRBNB_FEED = [
  'BEGIN:VCALENDAR',
  'PRODID;X-RICAL-TZSOURCE=TZINFO:-//Airbnb Inc//Hosting Calendar 1.0//EN',
  'CALSCALE:GREGORIAN',
  'VERSION:2.0',
  'BEGIN:VEVENT',
  'DTSTAMP:20270101T120000Z',
  'DTSTART;VALUE=DATE:20270710',
  'DTEND;VALUE=DATE:20270713',
  'SUMMARY:Reserved',
  'UID:1418fb94e984-aaaa@airbnb.com',
  'DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/de',
  ' tails/HMFAKE0001\\nPhone Number (Last 4 Digits): 0000',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'DTSTAMP:20270101T120000Z',
  'DTSTART;VALUE=DATE:20270731',
  'DTEND;VALUE=DATE:20270802',
  'SUMMARY:Airbnb (Not available)',
  'UID:1418fb94e984-bbbb@airbnb.com',
  'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n') + '\r\n'

const iso = (d: Date) => d.toISOString()
const throwsCategory = (text: string, category: string) =>
  assert.throws(() => parseIcs(text), (e) => e instanceof IcsParseError && e.message === category)

// --- Reading ---
const events = parseIcs(AIRBNB_FEED)
assert.equal(events.length, 2)
assert.deepEqual(
  events.map((e) => [e.uid, e.summary, iso(e.checkIn), iso(e.checkOut)]),
  [
    ['1418fb94e984-aaaa@airbnb.com', 'Reserved', '2027-07-10T00:00:00.000Z', '2027-07-13T00:00:00.000Z'],
    ['1418fb94e984-bbbb@airbnb.com', 'Airbnb (Not available)', '2027-07-31T00:00:00.000Z', '2027-08-02T00:00:00.000Z'],
  ],
  'all-day dates land on UTC midnight; DTEND is already the checkout day',
)
assert.equal(Object.keys(events[0]).includes('description'), false, 'the reservation link and phone digits are not kept')
console.log('PASS: Airbnb-shaped feed parsed to exact UTC dates')

// Bare LF line endings and a missing DTEND (a one-day event).
const oneDay = parseIcs('BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20270105\nEND:VEVENT\nEND:VCALENDAR\n')
assert.equal(iso(oneDay[0].checkOut), '2027-01-06T00:00:00.000Z')
assert.equal(oneDay[0].uid, '20270105-20270106', 'a missing UID is derived from the dates')
// A calendar with no events is a real answer: nothing is reserved.
assert.deepEqual(parseIcs('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n'), [])
console.log('PASS: missing DTEND, bare LF and an empty calendar')

// Anything we cannot fully read is refused whole — never a partial list.
throwsCategory('<html><body>503 Service Unavailable</body></html>', 'not a calendar')
throwsCategory('', 'not a calendar')
throwsCategory(AIRBNB_FEED.slice(0, AIRBNB_FEED.indexOf('END:VEVENT')), 'truncated calendar')
throwsCategory(AIRBNB_FEED.replace('END:VCALENDAR\r\n', ''), 'truncated calendar')
throwsCategory(AIRBNB_FEED.replace('DTSTART;VALUE=DATE:20270710', 'DTSTART;VALUE=DATE:soon'), 'bad event date')
throwsCategory(AIRBNB_FEED.replace('DTSTART;VALUE=DATE:20270710\r\n', ''), 'bad event date')
throwsCategory(AIRBNB_FEED.replace('DTEND;VALUE=DATE:20270713', 'DTEND;VALUE=DATE:20270709'), 'bad event date')
throwsCategory(AIRBNB_FEED.replace('20270710', '20270231'), 'bad event date')
console.log('PASS: HTML, truncated feeds and unreadable dates are rejected')

// --- Writing ---
const day = (s: string) => new Date(s)
const ours = serializeIcs(
  [
    { checkIn: day('2027-06-01'), checkOut: day('2027-06-04') },
    { checkIn: day('2027-06-01'), checkOut: day('2027-06-04') }, // a booking and the visit made from it
    { checkIn: day('2027-05-20'), checkOut: day('2027-05-22') },
  ],
  new Date('2027-01-02T03:04:05.678Z'),
)
assert.ok(ours.endsWith('END:VCALENDAR\r\n'))
assert.equal(ours.split('\r\n').filter((l) => l === 'BEGIN:VEVENT').length, 2, 'identical ranges become one event')
assert.ok(ours.includes('DTSTART;VALUE=DATE:20270601\r\nDTEND;VALUE=DATE:20270604'))
assert.ok(ours.includes('DTSTAMP:20270102T030405Z'))
assert.deepEqual(
  parseIcs(ours).map((e) => [iso(e.checkIn), iso(e.checkOut), e.summary]),
  [
    ['2027-05-20T00:00:00.000Z', '2027-05-22T00:00:00.000Z', 'Reserved'],
    ['2027-06-01T00:00:00.000Z', '2027-06-04T00:00:00.000Z', 'Reserved'],
  ],
  'what we write reads back unchanged',
)
console.log('PASS: export round-trips and dedupes')

// --- Secrets ---
assert.equal(secretMatches('abc', 'abc'), true)
assert.equal(secretMatches('abd', 'abc'), false)
assert.equal(secretMatches('abc', undefined), false, 'an unset secret never matches')
assert.equal(secretMatches('', ''), false)
assert.equal(secretMatches(null, 'abc'), false)
console.log('PASS: secret comparison')

// --- Sync against the real schema, with a local HTTP server standing in for Airbnb ---
const TAG = 'ical-smoke'
const SOURCE = 'ICAL_SMOKE'

async function cleanup() {
  await prisma.apartment.deleteMany({ where: { name: TAG } }) // cascades to blocks, bookings, visits
  await prisma.externalBlock.deleteMany({ where: { source: SOURCE } })
  await prisma.icalSync.deleteMany({ where: { source: SOURCE } })
  await prisma.user.deleteMany({ where: { email: { startsWith: TAG } } })
}

async function main() {
  let respond: { status: number; body: string } = { status: 200, body: AIRBNB_FEED }
  const server = createServer((_req, res) => {
    res.writeHead(respond.status, { 'Content-Type': 'text/calendar' })
    res.end(respond.body)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/calendar.ics`

  // The failure cases below are meant to log; keep the expected noise out of the output.
  const realError = console.error
  const logged: string[] = []
  console.error = (...args: unknown[]) => { logged.push(String(args[0])) }

  try {
    await cleanup()
    const apartment = await prisma.apartment.create({ data: { name: TAG, address: 'Rääma 9a' } })
    const guest = await prisma.user.create({
      data: { email: `${TAG}@example.invalid`, password: 'not-a-real-hash', name: 'Private Guest Name', role: 'CLIENT' },
    })
    // Our own stay, made the way a confirmed booking makes one: a Booking plus its Visit.
    await prisma.booking.create({
      data: {
        apartmentId: apartment.id, guestName: 'Private Guest Name', guestEmail: `${TAG}@example.invalid`,
        guestPhone: '+372 5550 0000', notes: 'private note', status: 'CONFIRMED',
        checkIn: day('2027-08-10'), checkOut: day('2027-08-12'),
      },
    })
    await prisma.visit.create({
      data: { userId: guest.id, apartmentId: apartment.id, checkIn: day('2027-08-10'), checkOut: day('2027-08-12') },
    })
    const blockCount = () => prisma.externalBlock.count({ where: { source: SOURCE } })
    const status = () => prisma.icalSync.findUniqueOrThrow({ where: { source: SOURCE } })

    // 1. A good feed is stored and blocks dates everywhere availability is decided.
    assert.deepEqual(await syncExternalCalendar(apartment.id, SOURCE, url), { ok: true, count: 2 })
    assert.equal(await blockCount(), 2)
    assert.equal(await hasBookingConflict(apartment.id, day('2027-07-11'), day('2027-07-14')), true)
    assert.equal(await hasBookingConflict(apartment.id, day('2027-07-13'), day('2027-07-15')), false, 'Airbnb checkout day is bookable')
    assert.equal(await hasBookingConflict(apartment.id, day('2027-07-08'), day('2027-07-10')), false, 'may end on an Airbnb arrival day')
    const good = await status()
    assert.ok(good.lastSuccessAt)
    assert.equal(good.lastError, null)
    console.log('PASS: imported Airbnb dates block bookings')

    // 2. Our export carries our own stay once, and neither Airbnb's dates nor anything personal.
    const ranges = await getOccupiedRanges(apartment.id, utcToday())
    assert.equal(ranges.filter((r) => r.source === 'external').length, 2)
    const exported = serializeIcs(ranges.filter((r) => r.source === 'local'), new Date())
    assert.deepEqual(parseIcs(exported).map((e) => iso(e.checkIn)), ['2027-08-10T00:00:00.000Z'])
    for (const secret of ['Private', 'Guest', TAG, '@example', '5550', 'private note', 'airbnb']) {
      assert.equal(exported.toLowerCase().includes(secret.toLowerCase()), false, `export must not contain "${secret}"`)
    }
    console.log('PASS: export has our stay only, with no personal data and no Airbnb echo')

    // 3. A feed we cannot read leaves the stored blocks alone and records why.
    const failures: [typeof respond, string][] = [
      [{ status: 503, body: 'Service Unavailable' }, 'HTTP 503'],
      [{ status: 200, body: '<html>Sign in to continue</html>' }, 'not a calendar'],
      [{ status: 200, body: AIRBNB_FEED.slice(0, 300) }, 'truncated calendar'],
    ]
    for (const [response, category] of failures) {
      respond = response
      assert.deepEqual(await syncExternalCalendar(apartment.id, SOURCE, url), { ok: false, error: category })
      assert.equal(await blockCount(), 2, `blocks must survive "${category}"`)
      const failed = await status()
      assert.equal(failed.lastError, category)
      assert.equal(failed.lastSuccessAt?.getTime(), good.lastSuccessAt?.getTime(), 'last success is not advanced')
    }
    assert.deepEqual(await syncExternalCalendar(apartment.id, SOURCE, 'http://127.0.0.1:1/calendar.ics'), { ok: false, error: 'feed unreachable' })
    assert.equal(await blockCount(), 2)
    assert.equal(logged.filter((l) => l.startsWith('[ical-sync]')).length, 4, 'every failure is logged with its tag')
    console.log('PASS: failed syncs keep the old blocks, record the reason and log it')

    // 4. A cancelled Airbnb reservation disappears on the next good sync.
    respond = { status: 200, body: AIRBNB_FEED.replace(/BEGIN:VEVENT[\s\S]*?END:VEVENT\r\n/, '') }
    assert.deepEqual(await syncExternalCalendar(apartment.id, SOURCE, url), { ok: true, count: 1 })
    assert.equal(await hasBookingConflict(apartment.id, day('2027-07-11'), day('2027-07-14')), false)
    assert.equal(await hasBookingConflict(apartment.id, day('2027-07-31'), day('2027-08-02')), true)
    assert.equal((await status()).lastError, null)
    console.log('PASS: a cancelled reservation frees its dates')

    console.log('\nAll iCal smoke tests passed.')
  } finally {
    console.error = realError
    await cleanup()
    await prisma.$disconnect()
    server.close()
  }
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err)
  process.exit(1)
})
