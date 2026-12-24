import { describe, expect, test, vi } from 'vitest'
import type { Case, ErrandId } from '@/lib/types'
import { complaintDates, dueDate, localToday } from '@/lib/dates'
import { makeCase, makeVisit } from './support/fixtures'

function due(errand: ErrandId, papersCompleteOn: string | null, overrides: Partial<Case> = {}) {
  const visit = makeVisit({ outcome: 'accepted', papersCompleteOn })
  return dueDate(makeCase(errand, { visits: [visit], ...overrides }))
}

describe('RBI time limits', () => {
  test('dormant skips the fourth Saturday and Sunday', () =>
    expect(due('dormant', '2026-12-25')).toMatchObject({ date: '2026-12-30', kind: 'rbi' }))

  test('dormant skips the second Saturday', () =>
    expect(due('dormant', '2027-01-08')?.date).toBe('2027-01-13'))

  test('dormant counts the first, third and fifth Saturdays', () => {
    expect(due('dormant', '2027-01-01')?.date).toBe('2027-01-05')
    expect(due('dormant', '2027-01-15')?.date).toBe('2027-01-19')
    expect(due('dormant', '2027-01-29')?.date).toBe('2027-02-02')
  })

  test('dormant label warns that bank holidays are not counted', () =>
    expect(due('dormant', '2026-12-25')?.label).toContain('Bank ki chhuttiyan nahi gini hain'))

  test('late parent claim is 15 calendar days from complete papers', () =>
    expect(due('late-parent', '2026-12-25')).toMatchObject({ date: '2027-01-09', kind: 'rbi' }))

  test('zero-balance conversion is seven days from the written request', () =>
    expect(due('zero-balance', '2026-12-25', { answers: { convertExisting: 'yes' } }))
      .toMatchObject({ date: '2027-01-01', kind: 'rbi' }))

  test('property papers are due 30 days from full repayment', () =>
    expect(due('property-papers', '2026-12-25')).toMatchObject({ date: '2027-01-24', kind: 'rbi' }))

  test('lost property papers give the bank 30 more days', () => {
    const visits = [makeVisit({ cardId: 'papers-lost', papersCompleteOn: '2026-12-25' })]
    expect(dueDate(makeCase('property-papers', { visits }))?.date).toBe('2027-02-23')
  })

  test('property papers count from repayment, whatever else the bank asks for', () => {
    const visits = [
      makeVisit({ outcome: 'refused', papersCompleteOn: '2026-12-25' }),
      makeVisit({ date: '2026-12-28', outcome: 'papers-missing', missing: ['PAN'] }),
    ]
    expect(dueDate(makeCase('property-papers', { visits }))?.date).toBe('2027-01-24')
  })

  test('a corrected repayment date replaces the earlier one', () => {
    const visits = [
      makeVisit({ papersCompleteOn: '2026-01-01' }),
      makeVisit({ papersCompleteOn: '2026-12-01' }),
      makeVisit({ papersCompleteOn: null }),
    ]
    expect(dueDate(makeCase('property-papers', { visits }))?.date).toBe('2026-12-31')
  })

  test.each(['dormant', 'late-parent', 'property-papers'] as const)('%s has no date until the bank confirms in writing', errand =>
    expect(due(errand, null)).toBeNull())

  test('conversion has no RBI date until the bank confirms in writing', () =>
    expect(due('zero-balance', null, { answers: { convertExisting: 'yes' } })).toBeNull())
})

describe('suggested dates', () => {
  test.each(['kyc', 'zero-balance', 'parent-cant-come'] as const)('%s suggests seven days from the visit', errand =>
    expect(due(errand, null)).toEqual({
      date: '2027-01-01', kind: 'suggested', label: 'Ye hamari salah hai, RBI ka niyam nahi',
    }))
})

describe('which visit counts', () => {
  test('no visit gives no date', () => expect(dueDate(makeCase('kyc'))).toBeNull())

  test('a finished case has no date', () =>
    expect(due('kyc', null, { status: 'done' })).toBeNull())

  test('a later refusal keeps the clock the bank already confirmed', () => {
    const visits = [
      makeVisit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' }),
      makeVisit({ date: '2026-12-28', outcome: 'refused' }),
    ]
    expect(dueDate(makeCase('late-parent', { visits }))?.date).toBe('2027-01-09')
  })

  test('a second confirmation does not push the deadline back', () => {
    const visits = [
      makeVisit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' }),
      makeVisit({ date: '2026-12-28', outcome: 'accepted', papersCompleteOn: '2026-12-28' }),
    ]
    expect(dueDate(makeCase('late-parent', { visits }))?.date).toBe('2027-01-09')
  })

  test('the clock restarts when newly requested papers are confirmed', () => {
    const visits = [
      makeVisit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' }),
      makeVisit({ date: '2026-12-28', outcome: 'papers-missing', missing: ['PAN'] }),
      makeVisit({ date: '2026-12-30', outcome: 'accepted', papersCompleteOn: '2026-12-30' }),
    ]
    expect(dueDate(makeCase('late-parent', { visits }))?.date).toBe('2027-01-14')
  })

  test.each(['kyc', 'late-parent'] as const)('missing papers stop the clock for %s', errand => {
    const visits = [
      makeVisit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' }),
      makeVisit({ date: '2026-12-28', outcome: 'papers-missing', missing: ['PAN'] }),
    ]
    expect(dueDate(makeCase(errand, { visits }))).toBeNull()
  })
})

describe('date-only arithmetic', () => {
  test('crosses a leap day', () => expect(due('late-parent', '2028-02-20')?.date).toBe('2028-03-06'))

  test.each(['2026-02-30', '25-12-2026', ''])('rejects %j', bad =>
    expect(() => complaintDates(bad)).toThrow(RangeError))
})

test('ombudsman window opens once 30 full days have passed and closes 90 days after they end', () =>
  expect(complaintDates('2026-12-25')).toEqual({ ombudsmanFrom: '2027-01-25', ombudsmanUntil: '2027-04-24' }))

test("today is the phone's own date, not the UTC one", () => {
  vi.stubEnv('TZ', 'Asia/Kolkata')
  expect(localToday(new Date('2026-12-25T20:00:00Z'))).toBe('2026-12-26')
  vi.unstubAllEnvs()
})
