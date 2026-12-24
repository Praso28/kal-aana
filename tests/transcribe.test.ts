import fs from 'node:fs'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { POST } from '@/app/api/transcribe/route'
import { MAX_BYTES } from '@/lib/ai/transcribe'
import { resetLimits } from '@/lib/limit'

type Fetch = (url: string, init: RequestInit) => Promise<Response>
const heard = (transcript: string) => vi.fn<Fetch>(async () => Response.json({ transcript, language_code: 'hi-IN' }))

beforeEach(() => {
  resetLimits()
  vi.stubEnv('SARVAM_API_KEY', 'test-key')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

function send(audio: Blob | string | null) {
  const body = new FormData()
  if (audio !== null) body.set('audio', audio)
  return POST(new Request('http://localhost/api/transcribe', { method: 'POST', body }))
}
const clip = (type: string, bytes = 1000) => new Blob([new Uint8Array(bytes)], { type })

test.each([
  ['audio/webm;codecs=opus', 'audio/webm', 'clip.webm'],
  ['audio/webm', 'audio/webm', 'clip.webm'],
  ['audio/mp4', 'audio/mp4', 'clip.mp4'],
])('sends a %s clip with exactly the fields the service needs', async (recorded, sentAs, name) => {
  const fetch = heard('charge lagega')
  vi.stubGlobal('fetch', fetch)
  const response = await send(clip(recorded))
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ text: 'charge lagega' })

  const [url, init] = fetch.mock.calls[0]
  const { file, ...fields } = Object.fromEntries(init.body as FormData) as { file: File } & Record<string, string>
  expect(url).toBe('https://api.sarvam.ai/speech-to-text')
  expect([file.type, file.name, file.size]).toEqual([sentAs, name, 1000])
  expect({ ...fields, keyterms: JSON.parse(fields.keyterms) }).toEqual({
    model: 'saaras:v4',
    mode: 'codemix',
    language_code: 'unknown',
    keyterms: ['succession certificate', 'nominee', 'KYC', 'BSBD', 'surety', 'acknowledgement'],
  })
})

test.each([
  ['another file type', clip('image/png'), 415],
  ['a clip over 2 MB', clip('audio/webm', MAX_BYTES + 1), 413],
  ['an empty clip', clip('audio/webm', 0), 400],
  ['text in place of a clip', 'hello', 400],
  ['no clip', null, 400],
])('refuses %s without calling the service', async (_name, audio, status) => {
  const fetch = heard('x')
  vi.stubGlobal('fetch', fetch)
  expect((await send(audio)).status).toBe(status)
  expect(fetch).not.toHaveBeenCalled()
})

test('refuses a huge upload by its declared size, before reading it', async () => {
  const request = new Request('http://localhost/api/transcribe', {
    method: 'POST',
    headers: { 'content-type': 'multipart/form-data; boundary=x', 'content-length': String(50 * 1024 * 1024) },
    body: 'x',
  })
  expect((await POST(request)).status).toBe(413)
  expect(request.bodyUsed).toBe(false)
})

test('accepts a clip of exactly 2 MB', async () => {
  vi.stubGlobal('fetch', heard('ok'))
  expect((await send(clip('audio/webm', MAX_BYTES))).status).toBe(200)
})

test.each([402, 429, 500, 503])('service status %i becomes a plain 503', async status => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":{"message":"quota"}}', { status })))
  const response = await send(clip('audio/webm'))
  expect(response.status).toBe(503)
  expect(await response.json()).toEqual({ error: 'unavailable' })
})

test('an answer with no transcript becomes a plain 503', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ hello: 1 })))
  expect((await send(clip('audio/webm'))).status).toBe(503)
})

test('the 21st clip in ten minutes is refused', async () => {
  vi.stubGlobal('fetch', heard('ok'))
  for (let i = 0; i < 20; i++) expect((await send(clip('audio/webm'))).status).toBe(200)
  expect((await send(clip('audio/webm'))).status).toBe(429)
})

test('the clip is never written to disk', async () => {
  vi.stubGlobal('fetch', heard('ok'))
  const writes = [
    vi.spyOn(fs, 'writeFile'), vi.spyOn(fs, 'writeFileSync'), vi.spyOn(fs, 'createWriteStream'),
    vi.spyOn(fs, 'open'), vi.spyOn(fs.promises, 'writeFile'), vi.spyOn(fs.promises, 'open'),
  ]
  await send(clip('audio/webm'))
  writes.forEach(write => expect(write).not.toHaveBeenCalled())
})
