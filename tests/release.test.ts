import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import cardData from '@/data/cards.json'

/** Loads the app as a release build in which people have checked only these cards. */
function releaseWith(checkedIds: string[]) {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_RELEASE', '1')
  const cards = cardData.cards.map(c => ({ ...c, checkedBy: checkedIds.includes(c.id) ? 'A person' : '' }))
  vi.doMock('@/data/cards.json', () => ({ default: { ...cardData, cards } }))
}
beforeEach(() => vi.unstubAllEnvs())

async function homeAndDemo() {
  const { Home } = await import('@/components/Home')
  const { default: ClerkPage } = await import('@/app/clerk/page')
  return [renderToStaticMarkup(createElement(Home)), renderToStaticMarkup(createElement(ClerkPage))]
}
const NOTHING_READY = 'Abhi koi kaam taiyaar nahi hai. Niyam jaanche ja rahe hain.'

test('with no rule checked, home and the demo say so instead of looking empty', async () => {
  releaseWith([])
  const [home, demo] = await homeAndDemo()
  for (const page of [home, demo]) {
    expect(page).toContain(NOTHING_READY)
    expect(page).not.toContain('<ul')
  }
  expect(home).not.toContain('Kaunsa kaam atka hai?')
  expect(home).not.toContain('href="/clerk"')
})

test('with every rule checked, home offers the errands and the demo', async () => {
  releaseWith(cardData.cards.map(c => c.id))
  const [home, demo] = await homeAndDemo()
  for (const page of [home, demo]) {
    expect(page).not.toContain(NOTHING_READY)
    expect(page.match(/<li>/g)).toHaveLength(6)
  }
  expect(home).toContain('href="/clerk"')
  expect(home).toContain('letter banaiye')
})

test('the demo offers only refusals that lead to a letter with a request in it', async () => {
  releaseWith(['dormant-penalty'])
  const [home, demo] = await homeAndDemo()
  expect(home).toContain('Band pada account')
  expect(home).not.toContain('href="/clerk"')
  expect(home).not.toContain('letter banaiye')
  expect(demo).toContain(NOTHING_READY)
  const { playableCards } = await import('@/lib/demo')
  expect(playableCards('dormant', { release: true })).toEqual([])
  expect(playableCards('dormant').length).toBeGreaterThan(1)
})
