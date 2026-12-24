import { expect, test } from 'vitest'
import { toIcs } from '@/lib/ics'

const unfold = (ics: string) => ics.replace(/\r\n /g, '')

test('is one all-day event on the given date', () => {
  const ics = toIcs('Bank follow-up', '2026-12-31')
  expect(ics).toContain('DTSTART;VALUE=DATE:20261231\r\n')
  expect(ics).toContain('DTEND;VALUE=DATE:20270101\r\n')
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1)
})

test('has the fields calendar apps require', () => {
  const ics = toIcs('Bank follow-up', '2026-12-31')
  for (const field of ['VERSION:2.0', 'PRODID:', 'UID:', 'DTSTAMP:']) expect(ics).toContain(field)
  expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
  expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
  expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
})

test('reminds at nine in the morning', () =>
  expect(toIcs('Bank follow-up', '2026-12-31')).toContain('TRIGGER:PT9H'))

test('a title cannot add its own calendar lines', () => {
  const ics = unfold(toIcs('Papers, stamp; copy\nEND:VEVENT\\', '2026-12-31'))
  expect(ics).toContain('SUMMARY:Papers\\, stamp\\; copy\\nEND:VEVENT\\\\\r\n')
})

test('folds long lines to 75 bytes without breaking Hindi text', () => {
  const title = 'बैंक से पूछिए '.repeat(12).trim()
  const ics = toIcs(title, '2026-12-31')
  for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(unfold(ics)).toContain(`SUMMARY:${title}\r\n`)
})

test('the same reminder keeps its id, and a different one does not', () => {
  const uid = (title: string) => /UID:(.+)\r\n/.exec(toIcs(title, '2026-12-31'))?.[1]
  expect(uid('A')).toBe(uid('A'))
  expect(uid('A')).not.toBe(uid('B'))
})
