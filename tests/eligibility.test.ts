import { expect, test } from 'vitest'
import { checkEligibility, getErrand, isConversion } from '@/lib/eligibility'
import type { Answers, ErrandId } from '@/lib/types'

const good: Record<string, Answers> = {
  dormant: { twoYearsNoUse: 'yes', freeze: 'no', kycPapers: 'yes' },
  kyc: { isDormant: 'no', idExpired: 'no', detailsChanged: 'no', addressChanged: 'no' },
  'zero-balance': { hasBsbdAnywhere: 'no', kycPapers: 'yes', convertExisting: 'no' },
  'parent-cant-come': { cannotCome: 'yes', jointAccount: 'no', chequeBookOnly: 'no', noThumb: 'no' },
  'property-papers': { personalLoan: 'yes', fullyRepaid: 'yes', repaidSinceNov2023: 'yes', repaidRecently: 'no' },
  'late-parent': { nomineeRegistered: 'yes', allHoldersDied: 'yes', courtOrder: 'no', ppfOrScss: 'no' },
}
const launch = Object.keys(good) as ErrandId[]
const check = (e: ErrandId, a: Answers = {}) => checkEligibility(e, 'commercial', { ...good[e], ...a })

test.each(launch)('%s passes when every answer is good', e => {
  expect(check(e)).toEqual({ status: 'ok' })
})

test.each([
  ['dormant', 'twoYearsNoUse', 'no', 'not-sure'],
  ['dormant', 'freeze', 'yes', 'not-sure'],
  ['dormant', 'kycPapers', 'no', 'clerk-right'],
  ['kyc', 'idExpired', 'yes', 'clerk-right'],
  ['kyc', 'detailsChanged', 'yes', 'not-sure'],
  ['zero-balance', 'hasBsbdAnywhere', 'yes', 'clerk-right'],
  ['zero-balance', 'kycPapers', 'no', 'clerk-right'],
  ['parent-cant-come', 'cannotCome', 'no', 'not-sure'],
  ['parent-cant-come', 'jointAccount', 'yes', 'not-sure'],
  ['property-papers', 'personalLoan', 'no', 'not-covered'],
  ['property-papers', 'fullyRepaid', 'no', 'clerk-right'],
  ['property-papers', 'repaidSinceNov2023', 'no', 'not-covered'],
  ['late-parent', 'nomineeRegistered', 'no', 'not-sure'],
  ['late-parent', 'allHoldersDied', 'no', 'not-sure'],
  ['late-parent', 'courtOrder', 'yes', 'clerk-right'],
  ['late-parent', 'ppfOrScss', 'yes', 'not-covered'],
] as const)('%s with %s = %s gives %s', (errand, id, answer, status) => {
  expect(check(errand, { [id]: answer })).toMatchObject({ status, message: expect.stringMatching(/\w/) })
})

test('KYC on a dormant account switches errand', () => {
  expect(check('kyc', { isDormant: 'yes' })).toEqual({ status: 'switch', to: 'dormant' })
})

test.each(launch)('%s: a co-operative bank is never given a rule', e => {
  expect(checkEligibility(e, 'other', good[e]).status).toBe('not-covered')
  expect(checkEligibility(e, 'unknown', good[e]).status).toBe('not-sure')
})

test.each(launch)('%s: any unknown or missing answer to a check that can stop is not sure', e => {
  for (const c of getErrand(e).checks.filter(c => c.stops)) {
    expect(check(e, { [c.id]: 'unknown' }).status).toBe('not-sure')
    const { [c.id]: _, ...missing } = good[e]
    expect(checkEligibility(e, 'commercial', missing).status).toBe('not-sure')
  }
})

test.each([['zero-balance', 'convertExisting'], ['kyc', 'addressChanged'], ['property-papers', 'repaidRecently'],
  ['parent-cant-come', 'chequeBookOnly'], ['parent-cant-come', 'noThumb']] as const)(
  '%s: %s only shapes the letter, so no answer stops the errand', (errand, id) => {
    for (const answer of ['yes', 'no', 'unknown'] as const) {
      expect(check(errand, { [id]: answer })).toEqual({ status: 'ok' })
    }
  })

test('only a clear yes counts as converting an existing account', () => {
  const zero = (convertExisting: Answers[string]) => isConversion({ errand: 'zero-balance', answers: { convertExisting } })
  expect([zero('yes'), zero('no'), zero('unknown')]).toEqual([true, false, false])
  expect(isConversion({ errand: 'dormant', answers: { convertExisting: 'yes' } })).toBe(false)
})

test('a loan that was settled counts like one that was repaid', () => {
  for (const check of getErrand('property-papers').checks.slice(1)) expect(check.ask).toMatch(/settle/)
  expect(check('property-papers', { fullyRepaid: 'no' })).toMatchObject({ message: expect.stringContaining('settle') })
})

test('someone who can come still hears about cheque books and blind customers', () =>
  expect(check('parent-cant-come', { cannotCome: 'no' })).toMatchObject({
    message: expect.stringMatching(/para 114.*para 117/),
  }))

test('a living joint holder is told about their own claim, not that the clerk is right', () =>
  expect(check('late-parent', { allHoldersDied: 'no' })).toMatchObject({ message: expect.stringContaining('Survivor') }))
