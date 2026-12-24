import { expect, test } from 'vitest'
import clerkRight from '@/eval/clerk-right.json'
import lines from '@/eval/lines.json'
import wrongErrand from '@/eval/wrong-errand.json'
import { getCard, getCards } from '@/lib/rules'
import { errandIds, type ErrandId } from '@/lib/types'

const launch: ErrandId[] = ['dormant', 'kyc', 'zero-balance', 'late-parent', 'property-papers', 'parent-cant-come']
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()

test.each(launch)('%s has ten lines, four of them outside its cards', errand => {
  const own = lines.filter(l => l.errand === errand)
  expect(own).toHaveLength(10)
  expect(own.filter(l => l.expect === 'none')).toHaveLength(4)
})

test('every expected card belongs to the errand being tested, and every card is tested', () => {
  const expected = lines.filter(l => l.expect !== 'none')
  expected.forEach(l => expect(getCard(l.expect)?.errand, l.line).toBe(l.errand))
  expect(new Set(expected.map(l => l.expect))).toEqual(new Set(launch.flatMap(e => getCards(e)).map(c => c.id)))
})

test('no line copies a phrase the matcher is shown', () => {
  const shown = launch.flatMap(e => getCards(e)).flatMap(c => [c.clerkLine, ...c.samples]).map(words)
  ;[...lines, ...wrongErrand, ...clerkRight].forEach(l => expect(shown).not.toContain(words(l.line)))
})

test('wrong-errand lines point to a different, real errand', () => {
  expect(wrongErrand).toHaveLength(10)
  wrongErrand.forEach(l => {
    const target = l.expect.replace('errand:', '')
    expect(errandIds).toContain(target)
    expect(target).not.toBe(l.errand)
  })
})

test.each(launch)('%s has five lines where no card should show', errand => {
  const own = clerkRight.filter(l => l.errand === errand)
  expect(own).toHaveLength(5)
  own.forEach(l => expect(l.expect).toBe('none'))
})
