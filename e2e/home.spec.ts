import { expect, test, type Page } from '@playwright/test'

test('a first visit shows every errand and the demo without scrolling', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.tile')).toHaveCount(6)
  for (const tile of await page.locator('.tile').all()) await expect(tile).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('link', { name: /Clerk aap baniye/ })).toBeInViewport()
})

test.describe('on the narrowest phones', () => {
  test.use({ viewport: { width: 320, height: 568 } })
  for (const path of ['/', '/clerk']) {
    test(`${path} fits without sideways scrolling`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    })
    test(`${path} fits with text at twice the size`, async ({ page }) => {
      await page.goto(path)
      await page.addStyleTag({ content: 'html { font-size: 200% }' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    })
  }
})

/** Holds the scripts back, as a weak signal would. The returned function lets them through. */
async function holdScripts(page: Page) {
  let release = () => {}
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(/_next\/static\/.*\.js/, async route => { await held; await route.continue() })
  return release
}

test('an errand tapped before the scripts arrive still opens', async ({ page }) => {
  const release = await holdScripts(page)
  await page.goto('/', { waitUntil: 'commit' })
  // The server sends Hindi. The user's own choice of Hinglish takes over once the scripts arrive.
  await page.getByRole('link', { name: /KYC अपडेट/ }).click()
  release()
  await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
  await expect(page).toHaveURL(/#\/case\//)
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Kal Aana' })).toBeVisible()
})

test('a returning user never sees the wrong screen while the scripts load', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /KYC update/ }).click()
  await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
  const release = await holdScripts(page)
  const home = page.getByRole('heading', { name: 'कल आना', includeHidden: true })

  await page.reload({ waitUntil: 'commit' })
  await expect(home).toBeAttached()
  await expect(home).toBeHidden()
  release()
  await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
})

test('with errands saved, the question for a new visitor never flashes up', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /KYC update/ }).click()
  await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
  await page.goto('about:blank')
  const release = await holdScripts(page)
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { name: 'कल आना' })).toBeVisible()
  await expect(page.locator('.ask')).toBeHidden()
  release()
  await expect(page.getByRole('heading', { name: 'Aapke kaam' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Naya kaam' })).toBeVisible()
})

test.describe('when the app cannot start', () => {
  const notice = (page: Page) => page.getByText('पेज पूरा नहीं खुला।')
  const reopen = (page: Page) => page.getByRole('button', { name: 'दोबारा खोलिए' })

  test('a case link says so, and opens the case once the signal is back', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: /KYC update/ }).click()
    await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
    await expect(notice(page)).toBeHidden()

    await page.route(/_next\/static\/.*\.js/, r => r.abort())
    await page.reload()
    await expect(notice(page)).toBeVisible()
    await page.unroute(/_next\/static\/.*\.js/)
    await reopen(page).click()
    await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
    await expect(notice(page)).toBeHidden()
  })

  test('scripts that never arrive bring the notice, and late ones take it away', async ({ page }) => {
    await page.clock.install()
    const release = await holdScripts(page)
    await page.goto('/#/new/kyc', { waitUntil: 'commit' })
    await expect(page.getByRole('heading', { name: 'कल आना', includeHidden: true })).toBeAttached()
    await page.clock.runFor(10_000)
    await expect(notice(page)).toBeHidden()
    await page.clock.runFor(6_000)
    await expect(notice(page)).toBeVisible()
    release()
    await expect(page.getByRole('heading', { name: 'Kaunsa bank hai?' })).toBeVisible()
    await expect(notice(page)).toBeHidden()
  })
})

test("the stamp stands beside the demo's heading", async ({ page }) => {
  await page.goto('/clerk')
  const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  const stamp = (await page.locator('.stamper').boundingBox())!
  expect(stamp.x).toBeGreaterThanOrEqual(heading.x + heading.width)
  expect(stamp.y).toBeLessThan(heading.y + heading.height)
})

test.describe('on an iPhone', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1' })

  test('says how to keep saved errands, and changes the advice once there is one', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText(/Add to Home Screen/)).toBeVisible()
    await page.getByRole('link', { name: /Band account/ }).click()
    await page.getByRole('button', { name: /SBI, PNB/ }).click()
    await page.goto('/')
    await expect(page.getByText(/Har hafte ek baar kholiye/)).toBeVisible()
  })
})

test('can be added to the Home Screen, and says nothing about iPhones elsewhere', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.getByText(/Add to Home Screen/)).toHaveCount(0)
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.display).toBe('standalone')
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true)
  const apple = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  expect((await request.get(apple!)).ok()).toBe(true)
})
