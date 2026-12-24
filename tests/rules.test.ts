import { expect, test } from 'vitest'
import source from '@/data/paragraphs.json'
import { getCard, getCards, sourceUrl } from '@/lib/rules'

const launch = ['dormant', 'kyc', 'zero-balance', 'late-parent'] as const
const allCards = launch.flatMap(e => getCards(e))
const paragraphs: Record<string, string> = source.paragraphs

test.each(allCards)('$id quotes RBI word for word', c => {
  expect(paragraphs[c.paragraph]).toContain(c.quote)
})

test('four launch errands have four cards each', () => {
  launch.forEach(e => expect(getCards(e)).toHaveLength(4))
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
