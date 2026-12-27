import { audioUrl } from './audio'
import type { Phrases } from './i18n'
import type { Card, Case } from './types'

const CACHE = 'kal-aana'
const PAGES = ['/', '/clerk']
const BUILD_FILES = '/_next/static/'

const supported = () => 'serviceWorker' in navigator && 'caches' in window

async function save(cache: Cache, url: string): Promise<void> {
  if (!(await cache.match(url))) await cache.add(url)
}

/**
 * Saves both pages and every file they need, then drops files left by older versions.
 * The pages are replaced last, so a signal lost halfway leaves the old version whole.
 */
export async function keepApp(): Promise<void> {
  if (!supported()) return
  await navigator.serviceWorker.register('/sw.js')
  if (!navigator.onLine) return
  const cache = await caches.open(CACHE)
  const needed = new Set<string>()

  const pages: [string, Response][] = []
  for (const page of PAGES) {
    const response = await fetch(page)
    if (!response.ok) return
    const html = await response.clone().text()
    for (const [file] of html.matchAll(/\/_next\/static\/[^"'\\\s<>]+/g)) needed.add(file)
    pages.push([page, response])
  }
  // The letters of a newly chosen language arrive just after its words.
  await document.fonts.ready
  for (const entry of performance.getEntriesByType('resource')) {
    const url = new URL(entry.name)
    if (url.origin === location.origin) needed.add(url.pathname + url.search)
  }
  const files = [...needed].filter(file => file.startsWith(BUILD_FILES))
  await Promise.all(files.map(file => save(cache, file)))
  for (const [page, response] of pages) await cache.put(page, response)

  for (const { url } of await cache.keys()) {
    const { pathname, search } = new URL(url)
    if (pathname.startsWith(BUILD_FILES) && !needed.has(pathname + search)) await cache.delete(url)
  }
}

type Connection = { saveData?: boolean; effectiveType?: string }

/** Saves an errand's spoken answers, one at a time. Skipped when data is scarce: they are a help, not a need. */
export async function keepAudio(cards: Card[], speaker: Case['speaker'], phrases: Phrases): Promise<void> {
  const connection = (navigator as { connection?: Connection }).connection
  if (!supported() || connection?.saveData || connection?.effectiveType?.includes('2g')) return
  const cache = await caches.open(CACHE)
  for (const card of cards) await save(cache, audioUrl(card, speaker, phrases))
}
