import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { GET } from '@/app/api/health/route'
import { POST as match } from '@/app/api/match/route'
import { resetLimits } from '@/lib/limit'

const check = () => GET(new Request('http://x/api/health'))
let log: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  resetLimits()
  vi.stubEnv('SARVAM_API_KEY', 'test-key')
  log = vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

test('is ok when the service answers', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ answers: {} })))
  const response = await check()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ ok: true })
  expect(log).not.toHaveBeenCalled()
})

test('says when the credits are used up', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('secret detail', { status: 402 })))
  const response = await check()
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ ok: false, reason: 'status 402' })
})

test('says when no key is set', async () => {
  vi.stubEnv('SARVAM_API_KEY', '')
  expect(await (await check()).json()).toEqual({ ok: false, reason: 'no API key is set' })
})

test('says when the service is too slow', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new DOMException('slow', 'TimeoutError') }))
  expect(await (await check()).json()).toEqual({ ok: false, reason: 'timed out' })
})

test.each([
  ['its code', new TypeError('fetch failed: test-key', { cause: { code: 'ECONNRESET' } }), 'request failed (ECONNRESET)'],
  ['its name when it has no code', new SyntaxError('charge lagega is not JSON'), 'request failed (SyntaxError)'],
])('a network error is told by %s, without its message', async (_name, error, reason) => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw error }))
  expect(await (await check()).json()).toEqual({ ok: false, reason })
  expect(log.mock.calls).toEqual([[`Sarvam /v2/systemone failed: ${reason}`]])
})

test.each([
  ['an error', () => new Response('charge lagega echoed', { status: 402 }), 'status 402'],
  ['a strange answer', () => Response.json({ said: 'charge lagega' }), 'unexpected answer'],
])('a match that fails with %s is logged without the words or the key', async (_name, answer, reason) => {
  vi.stubGlobal('fetch', vi.fn(async () => answer()))
  await match(new Request('http://x/api/match', { method: 'POST', body: JSON.stringify({ line: 'charge lagega', errand: 'dormant' }) }))
  expect(log.mock.calls).toEqual([[`Sarvam /v2/systemone failed: ${reason}`]])
})
