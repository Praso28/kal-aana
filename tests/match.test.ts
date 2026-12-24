import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AiUnavailable, post } from '@/lib/ai/client'
import { decide, matchLine } from '@/lib/match'

beforeEach(() => vi.stubEnv('SARVAM_API_KEY', 'test-key'))
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers() })

const reply = (probabilities: Record<string, number>) =>
  vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json({ answers: { refusal: { choice: 'x', confidence: 0.99, probabilities } } }))

test('0.85 is certain enough for one card', () => {
  expect(decide({ a: 0.85, b: 0.1, none: 0.05 })).toEqual({ kind: 'one', cardId: 'a' })
})
test('just under 0.85 offers the top two', () => {
  expect(decide({ a: 0.84, b: 0.1, none: 0.06 })).toEqual({ kind: 'two', cardIds: ['a', 'b'] })
})
test('0.50 still offers a card', () => {
  expect(decide({ a: 0.5, b: 0.4, none: 0.1 })).toEqual({ kind: 'two', cardIds: ['a', 'b'] })
})
test('under 0.50 is not sure', () => {
  expect(decide({ a: 0.49, b: 0.4, none: 0.11 })).toEqual({ kind: 'not-sure' })
})
test('none on top is not sure, however certain', () => {
  expect(decide({ none: 0.6, a: 0.4 })).toEqual({ kind: 'not-sure' })
  expect(decide({ none: 0.95, a: 0.05 })).toEqual({ kind: 'not-sure' })
})
test('a runner-up that is not a card is left out', () => {
  expect(decide({ a: 0.6, none: 0.35, b: 0.05 })).toEqual({ kind: 'two', cardIds: ['a'] })
  expect(decide({ a: 0.6, 'errand:kyc': 0.35, b: 0.05 })).toEqual({ kind: 'two', cardIds: ['a'] })
})
test('another errand on top offers a switch', () => {
  expect(decide({ 'errand:late-parent': 0.7, a: 0.3 })).toEqual({ kind: 'switch', to: 'late-parent' })
})
test('an empty answer is not sure', () => {
  expect(decide({})).toEqual({ kind: 'not-sure' })
})

test('the request offers this errand\'s cards, the other errands and none', async () => {
  const fetch = reply({ 'dormant-charge': 0.9, none: 0.1 })
  vi.stubGlobal('fetch', fetch)
  expect(await matchLine('do sau rupaye lagenge', 'dormant')).toEqual({ kind: 'one', cardId: 'dormant-charge' })

  const [url, init] = fetch.mock.calls[0]
  const body = JSON.parse(init.body as string)
  expect(url).toBe('https://api.sarvam.ai/v2/systemone')
  expect(new Headers(init.headers).get('api-subscription-key')).toBe('test-key')
  expect(body).toMatchObject({ model: 'sarvam-prism', state: 'do sau rupaye lagenge' })
  expect(Object.keys(body.questions.refusal.criteria).sort()).toEqual([
    'dormant-charge', 'dormant-home-branch', 'dormant-penalty', 'dormant-slow',
    'errand:kyc', 'errand:late-parent', 'errand:parent-cant-come', 'errand:property-papers', 'errand:zero-balance', 'none',
  ])
})

test('a card the service makes up is never shown', async () => {
  vi.stubGlobal('fetch', reply({ 'rbi-para-999': 0.99 }))
  expect(await matchLine('kuch bhi', 'dormant')).toEqual({ kind: 'not-sure' })
})

test.each([402, 429, 500, 503])('status %i makes matching unavailable', async status => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status })))
  expect(await matchLine('charge lagega', 'dormant')).toEqual({ kind: 'unavailable' })
})

test('an unexpected answer shape makes matching unavailable', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ hello: 1 })))
  expect(await matchLine('charge lagega', 'dormant')).toEqual({ kind: 'unavailable' })
})

test('a missing key makes matching unavailable without a call', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  vi.stubEnv('SARVAM_API_KEY', '')
  expect(await matchLine('charge lagega', 'dormant')).toEqual({ kind: 'unavailable' })
  expect(fetch).not.toHaveBeenCalled()
})

test('a silent service is given up on at the timeout', async () => {
  vi.stubGlobal('fetch', (_: string, init: RequestInit) =>
    new Promise((_ok, fail) => init.signal!.addEventListener('abort', () => fail(init.signal!.reason))))
  await expect(post('/anything', {}, 20)).rejects.toBeInstanceOf(AiUnavailable)
})

test('form data is sent as it is, so the browser boundary survives', async () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ ok: true }))
  vi.stubGlobal('fetch', fetch)
  const form = new FormData()
  await post('/anything', form)
  expect(fetch.mock.calls[0][1].body).toBe(form)
  expect(new Headers(fetch.mock.calls[0][1].headers).has('content-type')).toBe(false)
})
