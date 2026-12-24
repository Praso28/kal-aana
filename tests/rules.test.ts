import { expect, test } from 'vitest'
import source from '@/data/paragraphs.json'
import { getCard, getCards, sourceUrl } from '@/lib/rules'

const launch = ['dormant', 'kyc', 'zero-balance', 'late-parent', 'property-papers', 'parent-cant-come'] as const
const allCards = launch.flatMap(e => getCards(e))
const paragraphs: Record<string, string> = source.paragraphs

test.each(allCards)('$id quotes RBI word for word', c => {
  expect(paragraphs[c.paragraph]).toContain(c.quote)
})

test('a second quote used for a deadline is word for word too', () => {
  const withDeadline = allCards.filter(c => c.deadlineQuote)
  expect(withDeadline.map(c => c.id)).toEqual(['papers-lost'])
  withDeadline.forEach(c => expect(paragraphs[c.paragraph]).toContain(c.deadlineQuote))
})

test('every errand has at least four cards', () => {
  launch.forEach(e => expect(getCards(e).length).toBeGreaterThanOrEqual(4))
})

test('release hides unchecked cards', () => {
  const checked = allCards.filter(c => c.checkedBy)
  expect(launch.flatMap(e => getCards(e, { release: true }))).toEqual(checked)
})

test('no banned claims', () => {
  allCards.forEach(c =>
    expect(`${c.say.self} ${c.say.relative ?? ''}`).not.toMatch(/illegal|guarantee|jeet/i))
})

test('a card links to the RBI document it quotes', () => {
  expect(sourceUrl(getCard('dormant-charge')!)).toContain('Id=13140')
  expect(sourceUrl(getCard('kyc-receipt')!)).toContain('id=13141')
})

test('an unknown card id finds nothing', () => {
  expect(getCard('made-up')).toBeUndefined()
})

test('"nothing has changed" is only offered when nothing has', () => {
  const shown = (addressChanged?: 'yes' | 'no' | 'unknown') =>
    getCards('kyc', { answers: addressChanged ? { addressChanged } : {} }).map(c => c.id)
  expect(shown('no')).toEqual(['kyc-all-docs', 'kyc-receipt', 'kyc-rejected'])
  expect(shown('yes')).toEqual(['kyc-address', 'kyc-receipt', 'kyc-rejected'])
  expect(shown('unknown')).toEqual(['kyc-receipt', 'kyc-rejected'])
  expect(shown()).toEqual(['kyc-receipt', 'kyc-rejected'])
})

test('no card promises the daily compensation, which depends on whose fault the delay is', () =>
  allCards.forEach(c => expect(`${c.say.self} ${c.quote}`).not.toMatch(/5,?000/)))

test('reasons for a delay are only asked for once 30 days have passed', () => {
  const shown = (repaidRecently: 'yes' | 'no') => getCards('property-papers', { answers: { repaidRecently } }).map(c => c.id)
  expect(shown('yes')).not.toContain('papers-no-reason')
  expect(shown('no')).toContain('papers-no-reason')
})

test('withdrawal cards need a withdrawal, and the thumb and mark rules never show together', () => {
  const shown = (chequeBookOnly: 'yes' | 'no', noThumb: 'yes' | 'no') =>
    getCards('parent-cant-come', { answers: { chequeBookOnly, noThumb } }).map(c => c.id)
  expect(shown('no', 'no')).toEqual(['parent-bring', 'parent-thumb', 'parent-handover', 'parent-cheque-book'])
  expect(shown('no', 'yes')).toEqual(['parent-bring', 'parent-mark', 'parent-handover', 'parent-cheque-book'])
  expect(shown('yes', 'no')).toEqual(['parent-cheque-book'])
})
