import { describe, expect, test, vi } from 'vitest'
import { complaintReason, renderComplaint } from '@/lib/complaint'
import * as rules from '@/lib/rules'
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
  test('not when papers are missing, the case is done, or one was already sent', () => {
    expect(reason({ outcome: 'papers-missing' })).toBeNull()
    expect(reason({ outcome: 'refused' }, { status: 'done' })).toBeNull()
    expect(reason({ outcome: 'refused' }, { complaintSentOn: today })).toBeNull()
    expect(complaintReason(makeCase('dormant'), today)).toBeNull()
  })
})

describe('the complaint text', () => {
  const render = (visit = refused, c = {}, on = today) =>
    renderComplaint(makeCase('dormant', { visits: [visit], ...c }), visit, fields, on)

  test('says what happened and quotes the card word for word', () => {
    const text = render()
    expect(text).toContain('On 25 December 2026')
    expect(text).toContain('Clerk ne 200 rupaye maange.')
    expect(text).toContain('Para 210, RBI Business Conduct Directions, 2025')
    expect(text).toContain(`"${rules.getCard('dormant-charge')!.quote}"`)
    expect(text).toContain('complaint number')
  })

  test.each([
    'Clerk ne mana kiya. RBI para 999 kehta hai ki paise milenge.',
    'RBI paragraph no. 999 ke hisaab se galat hai',
    'Section 999 of the Act says so',
    'Niyam 999 dekhiye', 'clause C999', 'पैरा ९९९ देखिए', 'RBI circular RBI/2025-26/999', 'dhara 999',
  ])('leaves out a rule the note invented: %s', heard => {
    const text = render({ ...refused, heard })
    expect(text).not.toMatch(/999|९९९/)
    expect(text.match(/Para \d+/g)).toEqual(['Para 210'])
  })

  test('keeps the sentences around an invented rule', () =>
    expect(render({ ...refused, heard: 'Clerk ne mana kiya. RBI para 999 hai. Main wapas aa gaya.' }))
      .toContain('Clerk ne mana kiya. Main wapas aa gaya.'))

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

  test('never threatens or promises', () =>
    expect(render()).not.toMatch(/illegal|legal action|court|compensation|today/i))
})
