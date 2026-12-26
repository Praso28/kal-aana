import { expect, test } from 'vitest'
import { addsRuleOrNumber } from '@/lib/ai/invented'

const told = 'Clerk ne kaha kal aana, maine passbook di'

test.each([
  'kayda', 'kaayde', 'कायदा', 'vidhi', 'संविधान', 'R.B.I.', 'r b i', 'policy', 'norms', 'notification',
  'provision', 'Consumer Protection', 'compensation', 'thirty days', 'tees din', 'तीस दिन',
])('a note that adds "%s" is refused', added => {
  expect(addsRuleOrNumber(`${told}, ${added}`, told)).toBe(true)
  expect(addsRuleOrNumber(`${told}, ${added}`, `${told}, ${added}`)).toBe(false)
})

test.each([
  ['mr', 'कर्ज परिच्छेद 5'], ['mr', 'दहा दिवस'], ['bn', 'নিয়ম'], ['bn', 'তিন দিন'], ['gu', 'કાયદો'], ['gu', 'ત્રીસ દિવસ'],
  ['pa', 'ਨਿਯਮ'], ['pa', 'ਤੀਹ ਦਿਨ'], ['or', 'ନିୟମ'], ['or', 'ତିନି ଦିନ'], ['te', 'నిబంధన'], ['te', 'మూడు రోజులు'],
  ['kn', 'ನಿಯಮ'], ['kn', 'ಮೂವತ್ತು ದಿನ'], ['ta', 'விதி'], ['ta', 'மூன்று நாட்கள்'], ['ml', 'ചട്ടം'], ['ml', 'മുപ്പത് ദിവസം'],
])('in %s, a note that adds "%s" is refused', (_lang, added) => {
  expect(addsRuleOrNumber(`${told}, ${added}`, told)).toBe(true)
})

test('a number is the same number in any script', () => {
  expect(addsRuleOrNumber('15 days', '১৫ দিন')).toBe(false)
  expect(addsRuleOrNumber('15 days', '௧௬ நாள்')).toBe(true)
})

test('a word that only begins like a number is kept', () => {
  expect(addsRuleOrNumber('सातत्याने फोन केला', 'सारखा फोन केला')).toBe(false)
  expect(addsRuleOrNumber('पुढच्या आठवड्यात या', 'नंतर या')).toBe(false)
})

test.each([
  ['Clerk ne kal aane ko kaha. Passbook di gayi.', told],
  ['Clerk said to come tomorrow. I gave my passbook.', told],
  ['Clerk ne kaha form de do.', 'form de do bola clerk ne'],
])('an honest rewording is kept: %s', (written, original) => {
  expect(addsRuleOrNumber(written, original)).toBe(false)
})
