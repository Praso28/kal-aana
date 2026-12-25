import { expect, test, type Page } from '@playwright/test'

test.use({ storageState: { cookies: [], origins: [] }, timezoneId: 'Asia/Kolkata' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00+05:30'))
  await page.route('**/api/**', r => r.abort())
})

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()
/** Text in English letters that isn't a name, a short form or one of RBI's own quotes. */
const ENGLISH_LETTERS = /[A-Za-z]{3,}/g
const EXPECTED = new Set(['RBI', 'KYC', 'PAN', 'SBI', 'PNB', 'HDFC', 'ICICI', 'Hinglish', 'Para', 'Business', 'Conduct', 'Directions'])

async function expectHindi(page: Page) {
  const text = await page.evaluate(() => {
    const copy = document.querySelector('main')!.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[lang=en]').forEach(quote => quote.remove())
    return copy.textContent!
  })
  expect((text.match(ENGLISH_LETTERS) ?? []).filter(word => !EXPECTED.has(word))).toEqual([])
}

test('a new visitor can take an errand through all four steps in Hindi', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expectHindi(page)
  await page.getByRole('link', { name: 'बंद खाता चालू करना' }).click()
  await tap(page, /SBI, PNB/)
  for (const answer of [/^हाँ$/, /^नहीं$/, /^हाँ$/]) await tap(page, answer)
  const step = page.locator('[aria-current=step]')
  await expect(step).toHaveText(/कागज़/)
  await expectHindi(page)
  await tap(page, 'अब बैंक में हूँ')
  await expect(step).toHaveText(/बैंक/)
  await expectHindi(page)
  await tap(page, 'चार्ज लगेगा')
  await tap(page, 'हाँ, यही कहा')
  await expect(page.getByText(/बिना चार्ज के कर दीजिए/)).toBeVisible()
  await expectHindi(page)
  await tap(page, 'फिर भी मना किया')
  await expect(step).toHaveText(/चिट्ठी/)
  await expectHindi(page)
  await tap(page, /चिट्ठी दे दी/)
  await expect(step).toHaveText(/तारीख/)
  await tap(page, 'कागज़ ले लिए')
  await page.getByRole('checkbox').check()
  await tap(page, 'सेव कीजिए')
  await expect(page.getByRole('heading', { name: '30 दिसंबर 2026' })).toBeVisible()
  await expectHindi(page)
})

test('the switch changes every word at once and is remembered', async ({ page }) => {
  await page.goto('/')
  await tap(page, 'Hinglish')
  await expect(page.getByRole('heading', { name: 'Kal Aana' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi-Latn')
  await page.getByRole('link', { name: /Clerk aap baniye/ }).click()
  await expect(page.getByRole('heading', { name: 'Clerk aap baniye' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Clerk aap baniye' })).toBeVisible()
  await tap(page, 'हिंदी')
  await expect(page.getByRole('heading', { name: 'क्लर्क आप बनिए' })).toBeVisible()
})
