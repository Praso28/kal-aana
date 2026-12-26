import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { keepApp } from '@/lib/offline'

const ORIGIN = 'https://kal.test'
const page = (version: string) => `<script src="/_next/static/${version}.js"></script>`

/** As much of the browser's cache as the app uses. */
function memoryCache(entries: Record<string, string>) {
  const saved = new Map(Object.entries(entries))
  const path = (key: string | Request) => new URL(typeof key === 'string' ? key : key.url, ORIGIN).pathname
  return {
    saved,
    match: async (key: string | Request) => (saved.has(path(key)) ? new Response(saved.get(path(key))) : undefined),
    put: async (key: string, response: Response) => void saved.set(path(key), await response.text()),
    add: async (key: string) => {
      const response = await fetch(key)
      if (!response.ok) throw new TypeError('Not saved')
      saved.set(path(key), await response.text())
    },
    delete: async (key: string) => saved.delete(path(key)),
    keys: async () => [...saved.keys()].map(key => ({ url: ORIGIN + key })),
  }
}

let cache: ReturnType<typeof memoryCache>
beforeEach(() => {
  cache = memoryCache({ '/': page('old'), '/clerk': page('old'), '/_next/static/old.js': 'old code' })
  vi.stubGlobal('window', { caches: {} })
  vi.stubGlobal('caches', { open: async () => cache })
  vi.stubGlobal('navigator', { serviceWorker: { register: async () => {} }, onLine: true })
  vi.stubGlobal('performance', { getEntriesByType: () => [] })
  vi.stubGlobal('location', { origin: ORIGIN })
  vi.stubGlobal('document', { fonts: { ready: Promise.resolve() } })
})
afterEach(() => vi.unstubAllGlobals())

const serve = (answers: Record<string, string>) =>
  vi.stubGlobal('fetch', async (url: string) => {
    if (!(url in answers)) throw new TypeError('Signal lost')
    return new Response(answers[url])
  })

test('a new version replaces the old one once all of it is saved', async () => {
  serve({ '/': page('new'), '/clerk': page('new'), '/_next/static/new.js': 'new code' })
  await keepApp()
  expect(Object.fromEntries(cache.saved)).toEqual({
    '/': page('new'), '/clerk': page('new'), '/_next/static/new.js': 'new code',
  })
})

test.each([
  ['between the two pages', { '/': page('new') }],
  ['before the new files', { '/': page('new'), '/clerk': page('new') }],
])('a signal lost %s leaves the old version whole', async (_when, answers) => {
  serve(answers as Record<string, string>)
  await keepApp().catch(() => {})
  expect(Object.fromEntries(cache.saved)).toEqual({
    '/': page('old'), '/clerk': page('old'), '/_next/static/old.js': 'old code',
  })
})

/** Runs the real service worker and asks it for a page. */
async function openPage(network: () => Promise<Response>): Promise<Response> {
  const listeners: Record<string, (event: unknown) => void> = {}
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    self: { addEventListener: (name: string, run: (event: unknown) => void) => { listeners[name] = run }, location: { origin: ORIGIN } },
    caches: { open: async () => cache }, fetch: network, URL, Promise, setTimeout,
  })
  return new Promise(resolve => listeners.fetch({
    request: { method: 'GET', mode: 'navigate', url: `${ORIGIN}/` },
    respondWith: resolve,
  }))
}

test('a server error shows the saved page', async () => {
  const response = await openPage(async () => new Response('broken', { status: 500 }))
  expect(await response.text()).toBe(page('old'))
})

test('a server error is shown when nothing is saved', async () => {
  cache.saved.clear()
  expect((await openPage(async () => new Response('broken', { status: 500 }))).status).toBe(500)
})

test('a page the server answers is shown over the saved one', async () => {
  expect(await (await openPage(async () => new Response(page('new')))).text()).toBe(page('new'))
})
