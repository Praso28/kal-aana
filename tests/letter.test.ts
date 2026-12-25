import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import cardData from '@/data/cards.json'
import letterData from '@/data/letters.json'
import { LetterFields, letterClauses, renderLetter } from '@/lib/letter'
import * as rules from '@/lib/rules'
import type { Case, ErrandId } from '@/lib/types'
import { makeCase } from './support/fixtures'

const fields = { name: 'Meena Devi', branch: 'Sikar', accountEnding: '4321', holderName: 'Ram Lal', diedOn: '2026-10-05' }
const blank = { name: '', branch: '', accountEnding: '' }
const letter = (errand: ErrandId, overrides: Partial<Case> = {}) => renderLetter(makeCase(errand, overrides), fields)

const variants: [string, Case, string[]][] = [
  ['dormant', makeCase('dormant'), ['Para 204, RBI Business Conduct', 'Para 207, RBI Business Conduct', 'Para 210, RBI Business Conduct']],
  ['KYC with no change', makeCase('kyc'), ['Para 42(3)(i), RBI Know Your Customer', 'Para 42(5)(iii), RBI Know Your Customer']],
  ['KYC with a new address', makeCase('kyc', { answers: { addressChanged: 'yes' } }), ['Para 42(3)(ii), RBI Know Your Customer', 'Para 42(5)(iii), RBI Know Your Customer']],
  ['new zero balance', makeCase('zero-balance'), ['Para 86, RBI Business Conduct', 'Para 89, RBI Business Conduct']],
  ['zero balance conversion', makeCase('zero-balance', { answers: { convertExisting: 'yes' } }), ['Para 90, RBI Business Conduct']],
  ['withdrawal by thumb impression', makeCase('parent-cant-come'), ['Para 102(1), RBI Business Conduct', 'Para 103, RBI Business Conduct']],
  ['withdrawal by mark', makeCase('parent-cant-come', { answers: { noThumb: 'yes' } }), ['Para 102(2), RBI Business Conduct', 'Para 103, RBI Business Conduct']],
  ['cheque book', makeCase('parent-cant-come', { answers: { chequeBookOnly: 'yes', noThumb: 'yes' } }), ['Para 114, RBI Business Conduct']],
  ['property papers', makeCase('property-papers'), ['Para 354, RBI Business Conduct', 'Para 355, RBI Business Conduct', 'Para 358, RBI Business Conduct']],
  ['late parent', makeCase('late-parent'), ['Para 317, RBI Business Conduct', 'Para 286, RBI Business Conduct', 'Para 319, RBI Business Conduct']],
]

describe.each(variants)('%s letter', (_, c, citations) => {
  const { full, short, meaning } = renderLetter(c, fields)

  test('cites exactly its paragraphs', () => {
    expect(full.match(/Para \S+, RBI (Business Conduct|Know Your Customer)/g)).toEqual(citations)
  })
  test('has the parts a branch needs', () => {
    for (const part of ['To: The Branch Manager', 'Example Bank, Sikar branch', 'Subject: ', 'I enclose:', 'For branch use', 'Received on:', 'Reference:', 'Papers complete', 'Missing:', 'Signature or stamp:', 'Meena Devi']) {
      expect(full).toContain(part)
    }
    expect(full).toMatch(/^1\. /m)
  })
  test('explains every declaration and request in one Hinglish line each', () => {
    const requests = full.match(/^\d+\. /gm)!.length
    const [, declared] = full.match(/Subject: .*\n\n([\s\S]*?)\n\nI enclose/)!
    expect(meaning).toHaveLength(declared.split('\n\n').length + requests)
    for (const line of meaning) expect(line).toMatch(/^[A-Z][^\n{}]{10,140}$/)
  })
  test('has a short version of 60 words or fewer that keeps the paragraph numbers', () => {
    expect(short.trim().split(/\s+/).length).toBeLessThanOrEqual(60)
    for (const citation of citations) expect(short).toContain(citation.match(/Para (\S+),/)![1])
  })
  test('leaves no unfilled placeholder and makes no promise or threat', () => {
    for (const text of [full, short]) {
      expect(text).not.toMatch(/[{}]|undefined|null/)
      expect(text).not.toMatch(/illegal|you will win|money is mine|must do it today/i)
    }
  })
  test('prints blanks to fill by hand', () => {
    const empty = renderLetter({ ...c, bank: '' }, blank).full
    expect(empty).toContain('______ branch')
    expect(empty).toContain('Name: ______')
    expect(empty).not.toMatch(/[{}]|undefined|null/)
  })
})

test('every cited clause also has a card, so checking the cards checks the letters', () => {
  const carded = new Set(cardData.cards.map(c => c.clause))
  const cited = letterData.letters.flatMap(l => l.requests.flatMap(r => r.clauses))
  expect(cited.filter(clause => !carded.has(clause))).toEqual([])
})

describe('in a release', () => {
  // Checked state is stubbed, because the real data changes as people check cards.
  const checked = new Set<string>()
  beforeEach(() => {
    for (const clause of ['C204', 'C210']) checked.add(clause)
    vi.spyOn(rules, 'isClauseChecked').mockImplementation(clause => checked.has(clause))
  })
  afterEach(() => { vi.restoreAllMocks() })

  test('a request whose rule is unchecked is left out', () => {
    const { full, short } = renderLetter(makeCase('dormant'), fields, { release: true })
    expect(full.match(/Para \d+/g)).toEqual(['Para 204', 'Para 210'])
    expect(full).toMatch(/^2\. Activate the account/m)
    expect(short).toContain('para 204, 210')
    expect(renderLetter(makeCase('dormant'), fields, { release: true }).meaning.join()).not.toContain('teen working day')
  })
  test('only the clauses that are printed count', () => {
    expect(letterClauses(makeCase('dormant'), { release: true })).toEqual(['C204', 'C210'])
    expect(letterClauses(makeCase('dormant'))).toEqual(['C204', 'C207', 'C210'])
  })
  test.each(variants)('%s: with none of its rules checked there is nothing to ask for', (_, c) => {
    checked.clear()
    expect(letterClauses(c, { release: true })).toEqual([])
  })
  test('outside a release every request is kept', () =>
    expect(letter('dormant').full).toContain('Para 207'))
})

test('only an address change is declared when the address changed', () => {
  expect(letter('kyc', { answers: { addressChanged: 'yes' } }).full).not.toContain('no change')
  expect(letter('kyc', { answers: { addressChanged: 'no' } }).full).toContain('no change')
})

test('the claim letter names the parent and the date', () =>
  expect(letter('late-parent').full).toContain('account ending 4321 of late Ram Lal, who died on 5 October 2026.'))

test('papers the bank asked for are listed as enclosed', () => {
  const tasks = [
    { id: 'claim-form', label: 'Bank ka claim form', done: true },
    { id: 'missing-0-0', label: 'Cancelled cheque', done: false },
  ]
  const { full } = letter('late-parent', { tasks })
  expect(full).toContain('[ ] Cancelled cheque')
  expect(full).not.toContain('Bank ka claim form')
})

test.each(['12345', '12a4', '1234 5678'])('refuses %j as the last digits of an account', accountEnding =>
  expect(LetterFields.safeParse({ ...fields, accountEnding }).success).toBe(false))

test('a typed name stays on one line and is not treated as a placeholder', () => {
  const { full } = renderLetter(makeCase('dormant'), { ...fields, name: ' Meena\n\nTo: {branch} $& ' })
  expect(full).toContain('Name: Meena To: {branch} $&\n')
})

test('a branch from the list is addressed in full, and a typed one has no empty lines', () => {
  const known = { ...fields, address: 'Station Road,\nSikar 332001', ifsc: 'SBIN0099999' }
  expect(renderLetter(makeCase('dormant'), known).full)
    .toMatch(/^To: The Branch Manager\nExample Bank, Sikar branch\nStation Road, Sikar 332001\nIFSC: SBIN0099999\nDate: /)
  expect(letter('dormant').full).toMatch(/^To: The Branch Manager\nExample Bank, Sikar branch\nDate: /)
})
