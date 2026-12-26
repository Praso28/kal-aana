import { expect, test, type Page } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

/** Waits until the saved copy holds an address that contains each of these. */
async function saved(page: Page, ...parts: string[]) {
  await expect.poll(() => page.evaluate(async wanted => {
    const found = await Promise.all((await caches.keys()).map(async name => (await caches.open(name)).keys()))
    const urls = found.flat().map(request => request.url)
    return navigator.serviceWorker.controller !== null && wanted.every(part => urls.some(url => url.includes(part)))
  }, parts)).toBe(true)
}

test('after one visit, the app and the demo open with no network', async ({ page, context }) => {
  await page.goto('/')
  await saved(page, '/clerk', '/_next/static/')
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: /Band account/ }).click()
  await expect(page.getByRole('heading', { name: /Kaunsa bank/ })).toBeVisible()
  await page.goto('/')
  await page.getByRole('link', { name: /Clerk aap baniye/ }).click()
  await tap(page, /Band account/)
  await expect(page.getByRole('button', { name: /^Charge lagega/ })).toBeVisible()
})

test('a case opened with a network keeps its spoken answers without one', async ({ page, context }) => {
  await page.goto('/')
  await saved(page, '/clerk')
  await page.getByRole('link', { name: /Band account/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
  await saved(page, 'dormant-charge-self', 'dormant-home-branch-self', 'dormant-slow-self', 'dormant-penalty-self')
  await context.setOffline(true)
  await page.reload()
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByRole('button', { name: /Sunkar dekhiye/ })).toBeVisible()
})

test('a language chosen online still opens with no network, in its own letters', async ({ page, context }) => {
  await page.goto('/')
  await saved(page, '/clerk')
  await page.getByRole('button', { name: 'Bhasha badliye' }).click()
  await page.getByRole('link', { name: 'தமிழ்', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'வங்கியில் எந்த வேலை நிற்கிறது?' })).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(async () => {
    await context.setOffline(true)
    await page.reload()
    const opened = await page.getByRole('heading', { name: 'வங்கியில் எந்த வேலை நிற்கிறது?' }).isVisible({ timeout: 500 })
    const letters = await page.evaluate(async () => (await document.fonts.ready, [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family)))
    await context.setOffline(false)
    expect(opened).toBe(true)
    expect(letters).toContainEqual(expect.stringMatching(/Anek.Tamil$/))
  }).toPass()
})
