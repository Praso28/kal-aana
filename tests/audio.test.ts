import { existsSync, statSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import cardData from '@/data/cards.json'
import recordedLines from '@/data/recorded.json'
import spoken from '@/data/spoken.json'
import { speak } from '@/lib/ai/speak'
import { audioName, audioUrl } from '@/lib/audio'
import { phrases } from '@/lib/i18n'
import { LANGUAGES, isLoaded } from '@/lib/langs'
import { linesFor, outdated } from '@/lib/recordings'
import { getCard } from '@/lib/rules'
import { Card } from '@/lib/types'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

/** Every sentence the app can ask someone to say, by audio file name. */
const sentences = Card.array().parse(cardData.cards).flatMap(card => [
  [`${card.id}-self`, card.say.self],
  ...(card.say.relative ? [[`${card.id}-relative`, card.say.relative]] : []),
])
const spokenLines: Record<string, { written: string; spoken: string }> = spoken

test.each(sentences)('%s is spoken from the sentence on its card', (name, sentence) => {
  // If this fails, the card changed: correct data/spoken.json, then remake that file with make-audio.
  expect(spokenLines[name]?.written).toBe(sentence)
  expect(spokenLines[name].spoken).toMatch(/[\u0900-\u097F]/)
})

test('nothing is spoken that is not on a card', () => {
  expect(Object.keys(spokenLines).sort()).toEqual(sentences.map(([name]) => name).sort())
})

test('a relative hears their own sentence only where the card has one', () => {
  expect(audioName(getCard('claim-succession')!, 'relative')).toBe('claim-succession-relative')
  expect(audioName(getCard('claim-succession')!, 'self')).toBe('claim-succession-self')
  expect(audioName(getCard('claim-branch')!, 'relative')).toBe('claim-branch-self')
})

test('speak asks for Hindi mp3 and decodes it', async () => {
  vi.stubEnv('SARVAM_API_KEY', 'test-key')
  const fetch = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ request_id: '1', audios: [Buffer.from('sound').toString('base64')] }))
  vi.stubGlobal('fetch', fetch)
  expect((await speak('नमस्ते')).toString()).toBe('sound')
  const [url, init] = fetch.mock.calls[0]
  expect(url).toBe('https://api.sarvam.ai/text-to-speech')
  expect(JSON.parse(init.body as string)).toMatchObject({
    text: 'नमस्ते', language_code: 'hi-IN', model: 'bulbul:v4-flash', output_audio_codec: 'mp3',
  })
})

test('speak asks for the language it is given', async () => {
  vi.stubEnv('SARVAM_API_KEY', 'test-key')
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ audios: ['c291bmQ='] }))
  vi.stubGlobal('fetch', fetch)
  await speak('नमस्कार', 'mr')
  expect(JSON.parse(fetch.mock.calls[0][1].body as string)).toMatchObject({ language_code: 'mr-IN' })
})

test('speak refuses an answer with no sound in it', async () => {
  vi.stubEnv('SARVAM_API_KEY', 'test-key')
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ audios: [''] })))
  await expect(speak('नमस्ते')).rejects.toThrow()
})

test('a recording is outdated when it is missing or was made from other words', () => {
  const lines = { same: { spoken: 'a' }, reworded: { spoken: 'new' }, unmade: { spoken: 'c' }, lost: { spoken: 'd' } }
  const recorded = { same: 'a', reworded: 'old', lost: 'd' }
  expect(outdated(lines, recorded, name => name !== 'lost')).toEqual(['reworded', 'unmade', 'lost'])
})

const recorded: Record<string, string> = recordedLines

// Starts checking once the first recordings are made, which needs the API key.
test.runIf(Object.keys(recorded).length > 0)('every sentence has a recording of its current words', () => {
  const path = (name: string) => `public/audio/${name}.mp3`
  const hasSound = (name: string) => existsSync(path(name)) && statSync(path(name)).size > 0
  // If this fails, run `npm run audio`.
  expect(outdated(spokenLines, recorded, hasSound)).toEqual([])
})

const cards = Card.array().parse(cardData.cards)

test.each(LANGUAGES.filter(({ id }) => isLoaded(id)))('every sentence has a recording of its current words in $name', async ({ id }) => {
  const { default: words } = await import(`../data/lang/${id}.json`)
  const lines = linesFor(id, cards, words)
  expect(Object.keys(lines)).toHaveLength(sentences.length)
  const hasSound = (name: string) => existsSync(`public/audio/${name}.mp3`) && statSync(`public/audio/${name}.mp3`).size > 0
  // If this fails, run `npm run audio`.
  expect(outdated(lines, recorded, hasSound)).toEqual([])
})

const hindi = phrases('hi')

test('Hindi and Hinglish share a recording, and every other language has its own', () => {
  const card = getCard('claim-branch')!
  expect(audioUrl(card, 'self', phrases('hinglish'))).toBe(audioUrl(card, 'self', hindi))
  expect(audioUrl(card, 'self', { lang: 'mr', own: text => text })).toMatch(/^\/audio\/mr\/claim-branch-self\.mp3\?v=/)
})

test('a corrected translation gets a new address too', () => {
  const card = getCard('claim-branch')!
  const url = (translation: string) => audioUrl(card, 'self', { lang: 'mr', own: () => translation })
  expect(url('one')).not.toBe(url('two'))
})

test('a reworded sentence gets a new address, so an old saved recording is never played for it', () => {
  const card = getCard('claim-branch')!
  const reworded = { ...card, say: { ...card.say, self: `${card.say.self} Dhanyavaad.` } }
  expect(audioUrl(card, 'self', hindi)).toMatch(/^\/audio\/claim-branch-self\.mp3\?v=\w+$/)
  expect(audioUrl(reworded, 'self', hindi)).not.toBe(audioUrl(card, 'self', hindi))
})
