import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', r => r.abort())
  await page.goto('/')
})

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

async function openDormant(page: Page) {
  await page.getByRole('link', { name: /Band account/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
}

test('a tapped refusal shows its rule, and the case survives a reload', async ({ page }) => {
  await openDormant(page)
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText('No charges shall be levied for activation of inoperative accounts.')).toBeVisible()
  await expect(page.getByText(/Para 210/)).toBeVisible()

  await page.reload()
  await expect(page.getByText(/Para 210/)).toBeVisible()
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Band account.*Chal raha hai/ })).toBeVisible()
})

test('no rule shows until the clerk line is confirmed', async ({ page }) => {
  await openDormant(page)
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /Charge lagega/)
  await expect(page.getByText(/Para 210/)).toHaveCount(0)
  await tap(page, /Nahi, kuch aur/)
  await expect(page.getByRole('button', { name: /Charge lagega/ })).toBeVisible()
})

test('a co-operative bank gets no refusal list', async ({ page }) => {
  await page.getByRole('link', { name: /KYC update/ }).click()
  await tap(page, /Co-operative/)
  await expect(page.getByText(/sirf commercial banks/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Ab bank mein hoon/ })).toHaveCount(0)
})

test('an unlisted refusal gives the not-sure sentence', async ({ page }) => {
  await openDormant(page)
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /Inmein se kuch nahi/)
  await expect(page.getByText('Pakka nahi pata. Please unse poochhiye: kaunsa document chahiye, aur kis rule se? Likh kar maang lijiye.')).toBeVisible()
})

test('a relative speaks about the nominee, not as the nominee', async ({ page }) => {
  await page.getByRole('link', { name: /Guzre hue parent/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Nahi$/)
  await tap(page, /Mere ghar se koi aur/)
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /Succession certificate/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/^Yeh registered nominee hain/)).toBeVisible()
})

test('KYC on a dormant account moves to the dormant errand', async ({ page }) => {
  await page.getByRole('link', { name: /KYC update/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /Band account wala kaam/)
  await expect(page.getByRole('heading', { name: /Band account/ })).toBeVisible()
})
