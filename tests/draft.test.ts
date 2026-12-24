import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { POST } from '@/app/api/draft/route'
import { extractVisit } from '@/lib/ai/extract-visit'
import { resetLimits } from '@/lib/limit'

const visit = { whatWasSaid: 'Clerk ne kaha charge lagega', papersOffered: ['passbook'], staffRole: 'clerk' }
const reply = (content: unknown) => Response.json({
  choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }],
})
function stubReply(make: () => Response) {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => make())
  vi.stubGlobal('fetch', fetch)
  return fetch
}
const send = (body: unknown) => POST(new Request('http://x/api/draft', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body),
}))

beforeEach(() => { vi.stubEnv('SARVAM_API_KEY', 'test-key'); resetLimits() })
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('extractVisit', () => {
  test('returns the three fields the model filled in', async () => {
    stubReply(() => reply(visit))
    expect(await extractVisit('clerk ne charge maanga')).toEqual(visit)
  })

  test('asks for exactly the three fields as strict JSON', async () => {
    const fetch = stubReply(() => reply(visit))
    await extractVisit('clerk ne charge maanga')
    const [url, init] = fetch.mock.calls[0]
    const body = JSON.parse(String(init.body))
    expect(url).toMatch(/\/v1\/chat\/completions$/)
    expect(body).toMatchObject({
      model: 'sarvam-105b', reasoning_effort: null, max_tokens: 800,
      response_format: { type: 'json_schema', json_schema: { strict: true, schema: {
        additionalProperties: false, required: ['whatWasSaid', 'papersOffered', 'staffRole'],
      } } },
    })
  })

  test('never sends a run of six digits', async () => {
    const fetch = stubReply(() => reply(visit))
    await extractVisit('khata 123456789012, phone 98765 43210')
    const messages = JSON.parse(String(fetch.mock.calls[0][1].body)).messages
    expect(JSON.stringify(messages)).toContain('[number]')
    expect(JSON.stringify(messages)).not.toMatch(/\d[\d\s-]{4,}\d/)
  })

  describe('a rule or number the user did not give', () => {
    const typed = 'Clerk ne kaha charge lagega, 2 din baad aana'
    test.each([
      'Clerk ne mana kiya. RBI para 999 kehta hai.', 'para do sau das', 'पैरा दो सौ दस', 'अनुच्छेद बारह',
      'RBI ke niyam se do din mein paisa dena zaroori hai', 'ye kanoon ke khilaf hai', 'कानून के खिलाफ',
      'Clerk ne 200 rupaye maange', 'Clerk ne २०० rupaye maange', 'against banking guidelines', 'भारतीय रिज़र्व बैंक',
    ])('rejects the note: %s', async whatWasSaid => {
      stubReply(() => reply({ ...visit, whatWasSaid }))
      expect(await extractVisit(typed)).toBeNull()
    })
    test('is caught in the other fields too', async () => {
      stubReply(() => reply({ ...visit, papersOffered: ['Form 60'] }))
      expect(await extractVisit(typed)).toBeNull()
      stubReply(() => reply({ ...visit, staffRole: 'RBI officer' }))
      expect(await extractVisit(typed)).toBeNull()
    })
    test('is kept when the user said it, in either script', async () => {
      const note = { ...visit, whatWasSaid: 'Clerk ne kaha niyam 12 hai, 2 din baad aana' }
      stubReply(() => reply(note))
      expect(await extractVisit('क्लर्क ने कहा नियम १२ है, 2 din baad aana')).toEqual(note)
    })
  })

  test.each([
    ['not JSON', () => reply('Sure! Here it is')],
    ['a missing field', () => reply({ whatWasSaid: 'x' })],
    ['a wrong type', () => reply({ ...visit, papersOffered: 'passbook' })],
    ['an empty note', () => reply({ ...visit, whatWasSaid: ' ' })],
    ['no choices', () => Response.json({ choices: [] })],
    ['null content', () => Response.json({ choices: [{ message: { content: null } }] })],
    ['no credits', () => new Response('', { status: 402 })],
    ['rate limit', () => new Response('', { status: 429 })],
  ])('%s gives null, so the typed form shows', async (_, make) => {
    stubReply(make)
    expect(await extractVisit('kuch')).toBeNull()
  })
})

describe('the draft route', () => {
  test('returns the visit', async () => {
    stubReply(() => reply(visit))
    const res = await send({ text: 'clerk ne charge maanga' })
    expect(await res.json()).toEqual({ visit })
  })
  test('answers 200 with null when the service fails, with no detail', async () => {
    stubReply(() => new Response('secret detail', { status: 503 }))
    const res = await send({ text: 'clerk ne charge maanga' })
    expect([res.status, await res.json()]).toEqual([200, { visit: null }])
  })
  test.each(['{broken', { text: '' }, { text: 'x'.repeat(2001) }, {}])('rejects %j without calling the service', async body => {
    const fetch = stubReply(() => reply(visit))
    expect((await send(body)).status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })
  test('call 21 is refused without calling the service', async () => {
    const fetch = stubReply(() => reply(visit))
    for (let i = 0; i < 20; i++) expect((await send({ text: 'kuch' })).status).toBe(200)
    expect((await send({ text: 'kuch' })).status).toBe(429)
    expect(fetch).toHaveBeenCalledTimes(20)
  })
})
