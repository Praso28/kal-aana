import { beforeAll, describe, expect, test } from 'vitest'
import hindi from '@/data/hindi.json'
import { loadWords, phrases, type Key } from '@/lib/i18n'
import { LANGUAGES, isLoaded } from '@/lib/langs'

/** The letters each language is written in. */
const SCRIPTS: Record<string, string> = {
  mr: 'Devanagari', bn: 'Bengali', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada', or: 'Oriya', ml: 'Malayalam', pa: 'Gurmukhi',
}
/** Names, short forms and phone menu labels that stay in English letters in every language. */
const ENGLISH = new Set([
  'RBI', 'KYC', 'PAN', 'SBI', 'PNB', 'HDFC', 'ICICI', 'IFSC', 'PIN', 'BSBD', 'PPF', 'SCSS', 'Ombudsman', 'dormant', 'inoperative', 'surety', 'succession',
  'Small', 'Account', 'Senior', 'Citizen', 'Either', 'Survivor', 'Death', 'certificate', 'iPhone', 'Home', 'Screen', 'Safari', 'Share', 'Add',
  'Kal', 'Aana', 'iii',
])
const keys = Object.keys(hindi) as Key[]

describe.each(LANGUAGES.filter(({ id }) => isLoaded(id)))('$name', ({ id }) => {
  let words: Record<string, string>
  beforeAll(async () => {
    words = (await import(`../data/lang/${id}.json`)).default
    await loadWords(id)
  })

  test('has every sentence, and no others', () => {
    expect(Object.keys(words)).toEqual(keys)
    expect(keys.filter(key => !words[key]?.trim())).toEqual([])
  })

  test('keeps every number and every blank to fill', () => {
    const facts = (text: string) => (text.match(/\d+|\{\w+\}/g) ?? []).sort()
    for (const key of keys) expect(facts(words[key]), key).toEqual(facts(key))
  })

  test('is written in its own script', () => {
    const script = new RegExp(`\\p{Script=${SCRIPTS[id]}}`, 'gu')
    for (const key of keys) {
      const rest = words[key].replace(/\{\w+\}/g, '').replace(script, '')
      expect((rest.match(/[A-Za-z]{3,}/g) ?? []).filter(word => !ENGLISH.has(word)), key).toEqual([])
      expect(rest.match(/(?!\p{Script=Latin})\p{L}/gu) ?? [], key).toEqual([])
    }
  })

  test('writes dates with its own month names and ordinary digits', () => {
    const date = phrases(id).date('2026-12-30')
    expect(date).toMatch(/30/)
    expect(date).toMatch(/2026/)
    expect(date).toMatch(new RegExp(`\\p{Script=${SCRIPTS[id]}}`, 'u'))
  })
})
