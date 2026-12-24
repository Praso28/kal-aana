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
  ['Clerk ne kal aane ko kaha. Passbook di gayi.', told],
  ['Clerk said to come tomorrow. I gave my passbook.', told],
  ['Clerk ne kaha form de do.', 'form de do bola clerk ne'],
])('an honest rewording is kept: %s', (written, original) => {
  expect(addsRuleOrNumber(written, original)).toBe(false)
})
