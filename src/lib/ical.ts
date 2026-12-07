// Minimal iCalendar (RFC 5545) reader and writer for availability feeds.
// Pure: no I/O, no prisma — see src/lib/ical-sync.ts for the fetching side.
//
// ponytail: all-day VEVENTs only, which is all Airbnb's feed contains. A timed
// DTSTART is read by its date part, and RRULE/VTIMEZONE are ignored. Swap in
// node-ical if a source ever sends recurring or timed events.

const DAY_MS = 24 * 60 * 60 * 1000

export type IcsEvent = { uid: string; summary: string | null; checkIn: Date; checkOut: Date }

// The message is one of a fixed set of categories, safe to store and show to an admin.
export class IcsParseError extends Error {}

// YYYYMMDD (optionally followed by a time) -> that calendar day at UTC midnight,
// which is how stays are stored. Never built from local time.
function parseDay(value: string | undefined): Date | null {
  const m = value?.match(/^(\d{4})(\d{2})(\d{2})/)
  if (!m) return null
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date : null
}

const formatDay = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '')

// Throws IcsParseError rather than returning a partial list: the caller replaces all
// stored blocks with the result, so a silently dropped event would un-block real nights.
export function parseIcs(text: string): IcsEvent[] {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .replace(/\n[ \t]/g, '') // unfold continuation lines
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines[0]?.toUpperCase() !== 'BEGIN:VCALENDAR') throw new IcsParseError('not a calendar')
  if (lines[lines.length - 1].toUpperCase() !== 'END:VCALENDAR') throw new IcsParseError('truncated calendar')

  const events: IcsEvent[] = []
  let current: Record<string, string> | null = null

  for (const line of lines) {
    const upper = line.toUpperCase()
    if (upper === 'BEGIN:VEVENT') {
      if (current) throw new IcsParseError('truncated calendar')
      current = {}
    } else if (upper === 'END:VEVENT') {
      if (!current) throw new IcsParseError('truncated calendar')
      const checkIn = parseDay(current.DTSTART)
      if (!checkIn) throw new IcsParseError('bad event date')
      // No DTEND means a one-day event (RFC 5545 §3.6.1).
      const checkOut = current.DTEND === undefined ? new Date(checkIn.getTime() + DAY_MS) : parseDay(current.DTEND)
      if (!checkOut || checkOut <= checkIn) throw new IcsParseError('bad event date')
      events.push({
        uid: current.UID || `${formatDay(checkIn)}-${formatDay(checkOut)}`,
        summary: current.SUMMARY || null,
        checkIn,
        checkOut,
      })
      current = null
    } else if (current) {
      const colon = line.indexOf(':')
      if (colon === -1) continue
      // "DTSTART;VALUE=DATE" -> "DTSTART"; parameters are not needed for all-day events.
      const name = line.slice(0, colon).split(';')[0].toUpperCase()
      current[name] = line.slice(colon + 1).trim()
    }
  }
  if (current) throw new IcsParseError('truncated calendar')
  return events
}

// Publishes date ranges only. Every event is "Reserved": no guest names, no notes,
// nothing that identifies a person — the feed is read by a third party.
export function serializeIcs(ranges: { checkIn: Date; checkOut: Date }[], now: Date): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  // A confirmed booking and the Visit created from it cover the same dates: one event.
  const unique = [...new Set(ranges.map((r) => `${formatDay(r.checkIn)}-${formatDay(r.checkOut)}`))].sort()

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//booking-calendar//availability//EN',
    'CALSCALE:GREGORIAN',
    ...unique.flatMap((key) => {
      const [start, end] = key.split('-')
      return [
        'BEGIN:VEVENT',
        `UID:${key}@booking-calendar`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${start}`,
        `DTEND;VALUE=DATE:${end}`,
        'SUMMARY:Reserved',
        'END:VEVENT',
      ]
    }),
    'END:VCALENDAR',
  ]
  return lines.join('\r\n') + '\r\n'
}
