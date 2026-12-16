// Smoke test for the two-language support of the guest and cleaner apps.
// Run with: npm run test:i18n
//
// The dictionaries are plain objects, so the checks walk them directly — nothing is mocked.
import assert from 'node:assert/strict'
import { dictionaries, fill, formatDate, resolveLocale, translateError } from './i18n'

// Texts that are legitimately the same in both languages (brand names, symbols, loan words).
const SAME_IN_BOTH = new Set(['StayHost', 'Rääma 9a', 'Pärnu · Estonia', 'Video', 'WiFi', 'OK', 'Email', 'E-mail'])

type Leaf = { path: string; en: string; et: string }

function leaves(en: unknown, et: unknown, path: string, out: Leaf[]) {
  if (typeof en === 'string') {
    assert.equal(typeof et, 'string', `${path}: Estonian value is not a string`)
    out.push({ path, en, et: et as string })
    return
  }
  assert.ok(en && typeof en === 'object', `${path}: unexpected value`)
  for (const key of Object.keys(en as object)) {
    if (key === 'errors') continue // keyed by API message, checked separately
    assert.ok(et && typeof et === 'object' && key in (et as object), `${path}.${key}: missing in Estonian`)
    leaves((en as Record<string, unknown>)[key], (et as Record<string, unknown>)[key], `${path}.${key}`, out)
  }
}

function main() {
  // 1. Which language a visitor gets.
  assert.equal(resolveLocale('et', 'en-US,en;q=0.9'), 'et')
  assert.equal(resolveLocale('en', 'et-EE,et;q=0.9'), 'en')
  console.log('PASS: an explicit choice (cookie) wins over the device language')

  assert.equal(resolveLocale(undefined, 'et-EE,et;q=0.9,en;q=0.8'), 'et')
  assert.equal(resolveLocale(null, 'et'), 'et')
  console.log('PASS: an Estonian device defaults to Estonian')

  for (const header of ['en-US,en;q=0.9', 'fi-FI,fi;q=0.9,et;q=0.5', 'de', '', null, undefined])
    assert.equal(resolveLocale(undefined, header), 'en', `header ${JSON.stringify(header)}`)
  console.log('PASS: every other device (foreign guests, no header) defaults to English')

  assert.equal(resolveLocale('ru', 'et-EE'), 'et')
  assert.equal(resolveLocale('<script>', 'en-GB'), 'en')
  console.log('PASS: a junk cookie value is ignored, not trusted')

  // 2. Every English text has an Estonian one that is filled in and actually translated.
  const all: Leaf[] = []
  leaves(dictionaries.en, dictionaries.et, 'dict', all)
  assert.ok(all.length > 100, `expected the full dictionary, found only ${all.length} texts`)
  for (const l of all) assert.ok(l.et.trim().length > 0, `${l.path}: empty Estonian text`)
  console.log(`PASS: all ${all.length} texts have a non-empty Estonian version`)

  const untranslated = all.filter((l) => l.en === l.et && l.en.length > 3 && !SAME_IN_BOTH.has(l.en))
  assert.deepEqual(untranslated.map((l) => `${l.path} = "${l.en}"`), [])
  console.log('PASS: no text was left identical to the English one')

  // 3. Placeholders survive translation, or the number would vanish from the sentence.
  for (const l of all) {
    const names = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
    assert.equal(names(l.et), names(l.en), `${l.path}: placeholders differ`)
  }
  assert.equal(fill('{done}/{total}', { done: 1, total: 2 }), '1/2')
  assert.equal(fill('{missing} stays', {}), '{missing} stays')
  console.log('PASS: placeholders match in both languages and fill() substitutes them')

  // 4. API error messages.
  assert.equal(translateError('Invalid email or password', 'en'), 'Invalid email or password')
  assert.notEqual(translateError('Invalid email or password', 'et'), 'Invalid email or password')
  assert.equal(translateError('some message nobody mapped', 'et'), 'some message nobody mapped')
  console.log('PASS: known API errors are translated, unknown ones are shown as sent')

  // 5. Dates: same calendar day in both languages, whatever the machine's timezone.
  const stay = new Date('2026-12-31T00:00:00.000Z')
  assert.match(formatDate(stay, 'en'), /31/)
  assert.match(formatDate(stay, 'et'), /31/)
  assert.match(formatDate(stay, 'et'), /dets/)
  assert.match(formatDate(stay, 'en'), /Dec/)
  console.log('PASS: a stay date shows the same day in Estonian and English')

  console.log('\nAll i18n smoke tests passed.')
}

try {
  main()
} catch (err) {
  console.error('SMOKE TEST FAILED:', err)
  process.exit(1)
}
