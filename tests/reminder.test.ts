import { expect, test } from 'vitest'
import { newCase } from '@/lib/case'
import { toIcs } from '@/lib/ics'
import { mayLoseCases } from '@/lib/iphone'
import { reminderDetails } from '@/lib/reminder'
import type { Case } from '@/lib/types'

const visited: Case = {
  ...newCase('dormant', new Date('2026-12-20T10:00:00Z')),
  bank: 'Example Bank',
  branch: { ifsc: 'EXAM0000001', name: 'MAIN BAZAR', address: '' },
  visits: [{ date: '2026-12-20', cardId: null, heard: 'Meena ka account', outcome: 'refused', missing: [], papersCompleteOn: null }],
}

test('holds the bank, branch and dates, but not the user\'s note', () => {
  expect(reminderDetails({ ...visited, complaintSentOn: '2026-12-25' }, 'https://kal.test')).toBe([
    'Example Bank, MAIN BAZAR',
    'Branch gaye the: 20 December 2026',
    'Bank ko complaint bheji: 25 December 2026',
    'RBI Ombudsman ke liye aakhri date: 24 April 2027',
    'https://kal.test',
  ].join('\n'))
})

test('leaves out what is not known yet', () =>
  expect(reminderDetails({ ...visited, bank: '', branch: undefined }, 'https://kal.test')).toBe('Branch gaye the: 20 December 2026\nhttps://kal.test'))

test('the details go into the calendar event', () =>
  expect(toIcs('Bank', '2026-12-31', 'A, B\nC')).toContain('DESCRIPTION:A\\, B\\nC\r\n'))

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'
test.each([
  ['Safari on an iPhone', { userAgent: iphone, maxTouchPoints: 5, standalone: false }, true],
  ['the Home Screen app', { userAgent: iphone, maxTouchPoints: 5, standalone: true }, false],
  ['an iPad', { userAgent: mac, maxTouchPoints: 5, standalone: false }, true],
  ['a Mac', { userAgent: mac, maxTouchPoints: 0 }, false],
  ['an Android phone', { userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/140', maxTouchPoints: 5 }, false],
])('%s', (_name, device, expected) => expect(mayLoseCases(device)).toBe(expected))
