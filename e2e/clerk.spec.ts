import { expect, test, type Page } from '@playwright/test'
import cardData from '../data/cards.json' with { type: 'json' }

const allChecked = cardData.cards.every(card => card.checkedBy)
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
  await tap(page, /Band account/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
  await tap(page, /Phir bhi mana/)
  await expect(page.getByRole('heading', { name: '31 December 2026' })).toBeVisible()
  await expect(page.getByText(/papers poore hain/)).toBeVisible()
  await page.getByText('Letter padhiye').click()
  await expect(page.getByText(/To: The Branch Manager/)).toBeVisible()
  await expect(page.getByText(/Meena Devi/)).toBeVisible()
  await expect(page.getByText('Namoona: ye rule abhi kisi ne jaancha nahi hai')).toBeVisible({ visible: !allChecked })

  await tap(page, /Jump ahead/)
  await expect(page.getByRole('heading', { name: '1 January 2027' })).toBeVisible()
  await expect(page.getByText('Draft hai, bheja nahi gaya')).toBeVisible()
  await expect(page.getByText(/No charges shall be levied/)).toBeVisible()
  await expect(page.getByText('Fictional family, simulated dates')).toBeVisible()

  await tap(page, /Doosra kaam chuniye/)
  await expect(page.getByRole('button', { name: /KYC update/ })).toBeVisible()
})

test('a made-up excuse gives no rule', async ({ page }) => {
  await page.route('**/api/match', r => r.fulfill({ json: { kind: 'not-sure' } }))
  await page.goto('/clerk')
  await tap(page, /Band account/)
  await page.getByText(/Apna bahana likhiye/).click()
  await page.getByLabel(/Apna bahana likhiye/).fill('aaj computer ka janamdin hai')
  await tap(page, /^Dhoondhiye$/)
  await expect(page.getByText(/^Pakka nahi pata/)).toBeVisible()
  await expect(page.getByText(/Para \d/)).toHaveCount(0)
})

test('the demo never shows up among the user\'s own errands', async ({ page }) => {
  await page.goto('/clerk')
  await tap(page, /Band account/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await tap(page, /Phir bhi mana/)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Bank ka kaunsa kaam atka hai?' })).toBeVisible()
})

test('two refusals in one line can be answered one after the other', async ({ page }) => {
  await page.route('**/api/match', r => r.fulfill({ json: { kind: 'two', cardIds: ['dormant-home-branch', 'dormant-charge'] } }))
  await page.goto('/clerk')
  await tap(page, /Band account/)
  await expect(page.getByRole('button', { name: /Papers ki list/ })).toHaveCount(0)
  await page.getByText(/Apna bahana likhiye/).click()
  await page.getByLabel(/Apna bahana likhiye/).fill('home branch jao, charge lagega')
  await tap(page, /^Dhoondhiye$/)
  await expect(page.getByText(/Dono kaha ho/)).toBeVisible()
  await tap(page, /^Home branch jaiye/)
  await expect(page.getByText(/Para 204/)).toBeVisible()
  await tap(page, /Clerk ne kuch aur kaha/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
})

test('a suggested date is not told as if the bank had started a deadline', async ({ page }) => {
  await page.goto('/clerk')
  await tap(page, /KYC update/)
  await tap(page, /^Pata badla hai/)
  await tap(page, /Haan, yahi kaha/)
  await tap(page, /Phir bhi mana/)
  await expect(page.getByText('Ye hamari salah hai, RBI ka rule nahi')).toBeVisible()
  await expect(page.getByText(/likh diya/)).toHaveCount(0)
})
