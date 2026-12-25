import { expect, test } from 'vitest'
import cardData from '@/data/cards.json'
import errandData from '@/data/errands.json'
import hindi from '@/data/hindi.json'
import letterData from '@/data/letters.json'
import spoken from '@/data/spoken.json'
import { phrases } from '@/lib/i18n'

// Sentences written in the code are checked by their type, Key. These come from the data files.
const fromData = [
  ...errandData.errands.flatMap(e => [
    e.title, e.subtitle, ...e.papers.map(p => p.label),
    ...e.checks.flatMap(c => ['message' in c ? c.message : null, c.ask]),
  ]),
  ...letterData.letters.flatMap(l => [...l.opening, ...l.requests].map(part => part.meaning)),
  ...cardData.cards.flatMap(c => [c.clerkLine, c.say.self, c.say.relative, c.note]),
].filter(text => typeof text === 'string')

test('every sentence in the data files has Hindi', () => {
  expect(fromData.filter(text => !Object.hasOwn(hindi, text))).toEqual([])
})

test('the Hindi keeps every number and every blank to fill', () => {
  const facts = (text: string) => (text.match(/\d+|\{\w+\}/g) ?? []).sort()
  for (const [hinglish, script] of Object.entries(hindi)) expect(facts(script), hinglish).toEqual(facts(hinglish))
})

test('the sentence on screen is the one the recording says', () => {
  // The same word can be spelt or written as a number in more than one right way.
  const sounds = (text: string) => text.normalize('NFD').replace(/़/g, '').replace(/[ँं]/g, 'ं')
    .replaceAll('एप्लीकेशन', 'एप्लिकेशन').replaceAll('लिख कर', 'लिखकर').replaceAll('पंद्रह', '15').replaceAll('तीस', '30')
    .replace(/, यानी (\S+)/, '$1').replace(/[-\s()]/g, '')
  for (const { written, spoken: script } of Object.values(spoken)) {
    expect(sounds(phrases('hi').own(written))).toBe(sounds(script))
  }
})

test('words the user typed are never changed', () => {
  expect(phrases('hi').own('Cancelled cheque')).toBe('Cancelled cheque')
  expect(phrases('hi').own('constructor')).toBe('constructor')
})

test('dates read naturally in each language', () => {
  expect(phrases('hi').date('2026-12-30')).toBe('30 दिसंबर 2026')
  expect(phrases('hinglish').date('2026-12-30')).toBe('30 December 2026')
})
