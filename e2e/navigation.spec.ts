import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 320, height: 568 } })

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', r => r.abort())
  await page.goto('/')
  await page.getByRole('link', { name: /Band pada account/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
})

test('a letter opens at its heading, not halfway down', async ({ page }) => {
  await tap(page, 'Letter banaiye')
  await expect(page.getByRole('heading', { name: 'Branch ke liye letter' })).toBeInViewport()
})

test("the phone's Back button returns from the letter to the errand", async ({ page }) => {
  await tap(page, 'Letter banaiye')
  await page.goBack()
  await expect(page.getByRole('heading', { name: /Ye kaagaz le jaiye/ })).toBeVisible()
})

test('a reopened errand still shows its date after another refusal', async ({ page }) => {
  await tap(page, 'Branch mein kya hua?')
  await tap(page, 'Kaagaz le liye')
  await page.getByRole('checkbox').check()
  await tap(page, 'Save kijiye')
  await expect(page.getByText(/Is din tak kaam na ho/)).toBeVisible()
  await tap(page, /Clerk ne mana/)
  await tap(page, /15 din lagenge/)
  await tap(page, /Haan, yahi/)
  await page.goto('/')
  await page.getByRole('link', { name: /Chal raha hai/ }).click()
  await expect(page.getByText(/Is din tak kaam na ho/)).toBeVisible()
})

test('a letter survives a reload, and its heading has focus', async ({ page }) => {
  await tap(page, 'Letter banaiye')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Branch ke liye letter' })).toBeFocused()
})

test('Back from an answer returns to the errand, which still offers that answer', async ({ page }) => {
  await tap(page, /Clerk ne mana/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: /Ye kaagaz le jaiye/ })).toBeVisible()
  await tap(page, /Charge lagega/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
})

test('changing answers can be cancelled without losing them', async ({ page }) => {
  await tap(page, 'Jawab badliye')
  await tap(page, 'Rehne dijiye')
  await expect(page.getByRole('button', { name: /Clerk ne mana/ })).toBeVisible()
})

test('a finished errand looks finished and can be reopened', async ({ page }) => {
  await tap(page, 'Kaam poora ho gaya')
  await expect(page.getByText('Ye kaam poora ho gaya.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Clerk ne mana/ })).toHaveCount(0)
  await tap(page, 'Phir se kholiye')
  await expect(page.getByRole('button', { name: /Clerk ne mana/ })).toBeVisible()
})
