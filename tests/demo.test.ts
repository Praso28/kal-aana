import { expect, test } from 'vitest'
import { checkEligibility, errands } from '@/lib/eligibility'
import { DEMO_DAY, demoCase, refusedAgain } from '@/lib/demo'
import { getCards } from '@/lib/rules'

const launch = errands.map(e => e.id).filter(id => getCards(id).length > 0)

test.each(launch)('the made-up %s case has passed its checks', errand => {
  const c = demoCase(errand)
  expect(checkEligibility(errand, c.bankType, c.answers)).toEqual({ status: 'ok' })
})

test.each(launch.flatMap(e => getCards(e)))('refusing with $id ends in a follow-up date after the visit', card => {
  const c = refusedAgain(demoCase(card.errand), card.id, 'kal aana')
  expect(c.visits).toMatchObject([{ date: DEMO_DAY, cardId: card.id, heard: 'kal aana', outcome: 'refused' }])
  expect(c.due!.date > DEMO_DAY).toBe(true)
})

test('refusing a conversion starts RBI\'s seven days, not our suggestion', () => {
  expect(refusedAgain(demoCase('zero-balance'), 'zero-convert', 'x').due).toMatchObject({ kind: 'rbi' })
  expect(refusedAgain(demoCase('zero-balance'), 'zero-none', 'x').due).toMatchObject({ kind: 'suggested' })
})

test('refusing with a card that needs an answer gives the family that answer, so the letter fits', () => {
  expect(refusedAgain(demoCase('kyc'), 'kyc-address', 'x').answers.addressChanged).toBe('yes')
  expect(refusedAgain(demoCase('kyc'), 'kyc-receipt', 'x').answers.addressChanged).toBe('no')
})
