import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { POST } from '@/app/api/match/route'
import { resetLimits } from '@/lib/limit'

const send = (body: unknown) =>
  POST(new Request('http://x/api/match', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }))

beforeEach(() => { resetLimits(); vi.stubEnv('SARVAM_API_KEY', 'test-key') })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

test.each([
  ['{broken'],
  [{ line: '', errand: 'dormant' }],
  [{ line: 'x'.repeat(501), errand: 'dormant' }],
  [{ line: 'charge', errand: 'passport' }],
])('rejects %j without calling the service', async body => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  expect((await send(body)).status).toBe(400)
  expect(fetch).not.toHaveBeenCalled()
})

test('a failed match still answers 200, so the page can show the tap list', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('secret detail', { status: 402 })))
  const res = await send({ line: 'charge lagega', errand: 'dormant' })
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({ kind: 'unavailable' })
})

test('the 21st call in ten minutes is refused before the service is called', async () => {
  const fetch = vi.fn(async () => new Response('{}', { status: 503 }))
  vi.stubGlobal('fetch', fetch)
  for (let i = 0; i < 20; i++) await send({ line: 'charge', errand: 'dormant' })
  expect((await send({ line: 'charge', errand: 'dormant' })).status).toBe(429)
  expect(fetch).toHaveBeenCalledTimes(20)
})
