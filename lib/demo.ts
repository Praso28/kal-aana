import { answerChecks, applyVisit, newCase } from './case'
import { errands, getErrand, type Errand } from './eligibility'
import { letterClauses, type LetterFields } from './letter'
import { getCard, getCards } from './rules'
import type { Answers, Card, Case, ErrandId } from './types'

/** The demo's dates are made up, so they never depend on the day it is shown. */
export const DEMO_DAY = '2026-12-28'

export const DEMO_FIELDS: LetterFields = {
  name: 'Meena Devi', branch: 'Namoona Nagar', accountEnding: '0000', holderName: 'Ramesh Kumar', diedOn: '2026-10-05',
}

const CONVERSION_CARD = 'zero-convert'

/** A made-up case that has passed every check. It is never saved. */
export function demoCase(errand: ErrandId): Case {
  const answers: Answers = Object.fromEntries(
    getErrand(errand).checks.map(check => [check.id, check.stops === 'no' ? 'yes' : 'no']),
  )
  const c = answerChecks(newCase(errand, new Date(DEMO_DAY)), 'commercial', answers)
  return { ...c, bank: 'Namoona Bank' }
}

/** The clerk refuses a second time, after noting on the letter that it was received and is complete. */
export function refusedAgain(c: Case, cardId: string, heard: string): Case {
  const implied: Answers = cardId === CONVERSION_CARD ? { convertExisting: 'yes' } : getCard(cardId)?.needs ?? {}
  return applyVisit(
    { ...c, answers: { ...c.answers, ...implied } },
    { date: DEMO_DAY, cardId, heard, outcome: 'refused', missing: [], papersCompleteOn: DEMO_DAY },
  )
}

/** The refusals someone can play. Each one must lead to a letter that asks for something. */
export function playableCards(errand: ErrandId, opts: { release?: boolean } = {}): Card[] {
  return getCards(errand, opts).filter(card => letterClauses(refusedAgain(demoCase(errand), card.id, ''), opts).length > 0)
}

export function playableErrands(opts: { release?: boolean } = {}): Errand[] {
  return errands.filter(e => playableCards(e.id, opts).length > 0)
}
