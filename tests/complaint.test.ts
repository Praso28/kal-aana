import { describe, expect, test, vi } from 'vitest'
import cardData from '@/data/cards.json'
import { complaintReason, explainComplaint, renderComplaint } from '@/lib/complaint'
import * as rules from '@/lib/rules'
import type { Answers } from '@/lib/types'
import { makeCase, makeVisit } from './support/fixtures'

const fields = { name: 'Meena Devi', branch: 'Sikar', accountEnding: '4321' }
const refused = makeVisit({ cardId: 'dormant-charge', heard: 'Clerk ne 200 rupaye maange.' })
const due = { date: '2026-12-30', kind: 'rbi', label: '' } as const
const today = '2026-12-26'

describe('when a complaint is offered', () => {
  const reason = (visit: Parameters<typeof makeVisit>[0], c = {}, on = today) =>
    complaintReason(makeCase('dormant', { visits: [makeVisit(visit)], ...c }), on)

  test('right after a refusal or a missing receipt', () => {
    expect(reason({ outcome: 'refused' })).toBe('refused')
    expect(reason({ outcome: 'no-receipt' })).toBe('no-receipt')
  })
  test('once the date has passed, not on the day itself', () => {
    expect(reason({ outcome: 'accepted' }, { due }, '2026-12-30')).toBeNull()
    expect(reason({ outcome: 'accepted' }, { due }, '2026-12-31')).toBe('overdue')
  })
  test('not when papers are missing or the case is done', () => {
    expect(reason({ outcome: 'papers-missing' })).toBeNull()
    expect(reason({ outcome: 'refused' }, { status: 'done' })).toBeNull()
    expect(complaintReason(makeCase('dormant'), today)).toBeNull()
  })
  test("to the bank's own office from the day after the branch was sent one", () => {
    const sent = { complaintSentOn: today }
    expect(reason({ outcome: 'refused' }, sent)).toBeNull()
    expect(reason({ outcome: 'refused' }, sent, '2026-12-27')).toBe('unsettled')
    expect(reason({ outcome: 'refused' }, { ...sent, status: 'done' }, '2026-12-27')).toBeNull()
  })
})

describe('the complaint text', () => {
  const render = (visit = refused, c = {}, on = today) =>
    renderComplaint(makeCase('dormant', { visits: [visit], ...c }), visit, fields, on)

  test.each(cardData.cards.map(c => c.id))('ends the %s quote with one full stop', cardId => {
    const text = render(makeVisit({ ...refused, cardId }))
    expect(text).toMatch(/says: "[^"]+"\.?\n/)
    expect(text).not.toMatch(/\."\./)
  })
  test('says what happened and quotes the card word for word', () => {
    const text = render()
    expect(text).toContain('On 25 December 2026')
    expect(text).toContain('Clerk ne 200 rupaye maange.')
    expect(text).toContain('Para 210, RBI Business Conduct Directions, 2025')
    expect(text).toContain(`"${rules.getCard('dormant-charge')!.quote}"`)
    expect(text).toContain('complaint number')
  })

  test('after the branch, writes to the complaints office and says which branch and when', () => {
    const c = makeCase('dormant', { visits: [refused], complaintSentOn: today })
    const known = { ...fields, address: 'Station Road', ifsc: 'SBIN0099999' }
    const text = renderComplaint(c, refused, known, '2027-01-05')
    expect(text).toMatch(/^To: The Customer Complaints Office\nExample Bank\nDate: 5 January 2027/)
    expect(text).toContain('This is about:\nExample Bank, Sikar branch\nStation Road\nIFSC: SBIN0099999')
    expect(text).toContain('On 26 December 2026 I sent the branch a written complaint.')
    expect(text).toContain('Para 210')
    expect(text).not.toContain('Branch Manager')
    expect(text).toContain('I visited the branch and asked it to activate')
    expect(explainComplaint(c, refused, '2027-01-05')[0]).toContain('26 December 2026')
  })

  test("keeps the user's own words whole", () =>
    expect(render({ ...refused, heard: 'Clerk ne kaha para 12 dekho. Main wapas aa gaya.' }))
      .toContain('in my words: Clerk ne kaha para 12 dekho. Main wapas aa gaya.'))

  test('a branch that took the papers is not quoted the rule it broke earlier', () => {
    const accepted = makeVisit({ outcome: 'accepted', cardId: 'dormant-charge', papersCompleteOn: '2026-12-25' })
    expect(render(accepted, { due }, '2026-12-31').match(/Para \d+/g)).toEqual(['Para 207'])
  })

  test('with no card and no note it still makes no rule claim', () => {
    const text = render(makeVisit({ outcome: 'no-receipt' }))
    expect(text).not.toMatch(/Para|RBI/)
    expect(text).not.toMatch(/undefined|null|\n\n\n/)
  })

  test('an overdue complaint counts from the confirmed date and cites the time limit', () => {
    const accepted = makeVisit({ outcome: 'accepted', papersCompleteOn: '2026-12-25' })
    const text = render(accepted, { due }, '2026-12-31')
    expect(text).toContain('Para 207, RBI Business Conduct Directions, 2025')
    expect(text).toContain('30 December 2026')
    expect(text).toContain('Bank holidays are not counted')
  })

  test('names the withdrawal or the cheque book that was asked for', () => {
    const text = (answers: Answers) =>
      renderComplaint(makeCase('parent-cant-come', { visits: [refused], answers }), makeVisit(), fields, today)
    expect(text({ chequeBookOnly: 'no' })).toContain('allow a withdrawal for an account holder who cannot come')
    expect(text({ chequeBookOnly: 'yes' })).toContain('issue a cheque book')
  })

  test('late property papers quote the time limit and never claim money', () => {
    const visit = makeVisit({ cardId: 'papers-slow', papersCompleteOn: '2026-11-01' })
    const c = makeCase('property-papers', { visits: [visit], due: { ...due, date: '2026-12-01' } })
    const text = renderComplaint(c, visit, fields, today)
    expect(text.match(/Para \d+/g)).toEqual(['Para 354'])
    expect(text).not.toMatch(/5,?000|compensat/)
  })

  test('lost property papers quote both waits that make up the 60 days', () => {
    const visit = makeVisit({ cardId: 'papers-lost', papersCompleteOn: '2026-10-01' })
    const c = makeCase('property-papers', { visits: [visit], due: { ...due, date: '2026-11-30' } })
    const text = renderComplaint(c, visit, fields, today)
    expect(text.match(/Para \d+/g)).toEqual(['Para 359', 'Para 354', 'Para 359'])
    expect(text).toContain('an additional time of 30 days will be available to the bank to complete this procedure')
    expect(text).not.toMatch(/penalty|compensat/)
  })

  test('an overdue suggestion is not presented as a rule', () => {
    const c = makeCase('kyc', { due: { ...due, kind: 'suggested' } })
    const text = renderComplaint(c, makeVisit({ outcome: 'accepted' }), fields, '2026-12-31')
    expect(text).not.toMatch(/Para|RBI|time limit/)
  })

  test('in a release an unchecked rule is not quoted', () => {
    const isChecked = vi.spyOn(rules, 'isClauseChecked').mockReturnValue(false)
    const c = makeCase('dormant', { visits: [refused] })
    expect(renderComplaint(c, refused, fields, today, { release: true })).not.toMatch(/Para|RBI/)
    isChecked.mockReturnValue(true)
    expect(renderComplaint(c, refused, fields, today, { release: true })).toContain('Para 210')
    isChecked.mockRestore()
  })

  describe('its Hinglish explanation', () => {
    const explain = (visit = refused, c = {}, on = today, opts = {}) =>
      explainComplaint(makeCase('dormant', { visits: [visit], ...c }), visit, on, opts)

    test("says what happened, that the user's words are in it, and which rule is quoted", () => {
      const lines = explain()
      expect(lines).toHaveLength(4)
      expect(lines[0]).toContain('mana')
      expect(lines[1]).toContain('Aapki likhi baat')
      expect(lines[2]).toContain('para 210')
    })
    test('adds the missed date and its rule once overdue', () => {
      const text = explain(refused, { due }, '2026-12-31').join(' ')
      expect(text).toContain('date nikal')
      expect(text).toContain('para 210, 207')
    })
    test('mentions neither words nor rules when there are none', () =>
      expect(explain(makeVisit({ outcome: 'no-receipt' })).join(' ')).not.toMatch(/likhi baat|RBI/))
    test('does not mention a rule that a release leaves out', () => {
      const isChecked = vi.spyOn(rules, 'isClauseChecked').mockReturnValue(false)
      expect(explain(refused, {}, today, { release: true }).join(' ')).not.toContain('RBI')
      isChecked.mockRestore()
    })
  })

  test('never threatens or promises', () =>
    expect(render()).not.toMatch(/illegal|legal action|court|compensation|today/i))
})
