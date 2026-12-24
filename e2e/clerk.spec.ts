import { expect, test, type Page } from '@playwright/test'

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

/** Opens the demo, then cuts the network for the rest of the test. */
async function openOffline(page: Page) {
  await page.goto('/clerk')
  await page.waitForLoadState('networkidle')
  await page.context().setOffline(true)
}

test('a refusal ends in a dated follow-up, with no network', async ({ page }) => {
  await openOffline(page)
  await expect(page.getByText('Fictional family, simulated dates')).toBeVisible()
  await tap(page, /Band pada account/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
  await tap(page, /Phir bhi mana/)
  await expect(page.getByText(/31 December 2026/)).toBeVisible()
  await expect(page.getByText('Fictional family, simulated dates')).toBeVisible()
})

test('a made-up excuse gives no rule', async ({ page }) => {
  await page.route('**/api/match', r => r.fulfill({ json: { kind: 'not-sure' } }))
  await page.goto('/clerk')
  await tap(page, /Band pada account/)
  await page.getByLabel(/Clerk ki baat likhiye/).fill('aaj computer ka janamdin hai')
  await tap(page, /^Dhoondhiye$/)
  await expect(page.getByText(/^Pakka nahi pata/)).toBeVisible()
  await expect(page.getByText(/Para \d/)).toHaveCount(0)
})

test('the demo never shows up among the user\'s own errands', async ({ page }) => {
  await page.goto('/clerk')
  await tap(page, /Band pada account/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await tap(page, /Phir bhi mana/)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Kaunsa kaam atka hai?' })).toBeVisible()
})
