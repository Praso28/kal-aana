import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { Key } from '../lib/i18n'
import { LANGUAGES, isLoaded } from '../lib/langs'

test.use({ storageState: { cookies: [], origins: [] }, timezoneId: 'Asia/Kolkata' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00+05:30'))
  await page.route('**/api/**', r => r.abort())
})

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()
/** Text in English letters that isn't a name, a short form or one of RBI's own quotes. */
const ENGLISH_LETTERS = /[A-Za-z]{3,}/g
const EXPECTED = new Set(['RBI', 'KYC', 'PAN', 'SBI', 'PNB', 'HDFC', 'ICICI', 'Hinglish', 'IFSC', 'Ombudsman', 'Para', 'Business', 'Conduct', 'Directions', 'dormant', 'Kal', 'Aana'])

/** A new visitor chooses a language before anything else. */
async function start(page: Page, name = 'हिंदी') {
  await page.goto('/')
  await page.getByRole('link', { name, exact: true }).click()
}

/** Holds for every language but Hinglish, because the others use none of the English alphabet. */
async function expectOwnScript(page: Page) {
  const text = await page.evaluate(() => {
    const copy = document.querySelector('main')!.cloneNode(true) as HTMLElement
    copy.querySelectorAll('[lang=en]').forEach(quote => quote.remove())
    copy.querySelectorAll('*').forEach(part => part.append(' '))
    return copy.textContent!
  })
  expect((text.match(ENGLISH_LETTERS) ?? []).filter(word => !EXPECTED.has(word))).toEqual([])
}

test('a new visitor can take an errand through all four steps in Hindi', async ({ page }) => {
  await start(page)
  await expect(page.getByRole('heading', { name: 'बैंक का कौन-सा काम अटका है?' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  await expectOwnScript(page)
  await page.getByRole('link', { name: 'बंद खाता चालू करना' }).click()
  await tap(page, /SBI, PNB/)
  for (const answer of [/^हाँ$/, /^नहीं$/, /^हाँ$/]) await tap(page, answer)
  const step = page.locator('[aria-current=step]')
  await expect(step).toHaveText(/कागज़/)
  await expectOwnScript(page)
  await tap(page, 'अब बैंक में हूँ')
  await expect(step).toHaveText(/बैंक/)
  await expectOwnScript(page)
  await tap(page, 'चार्ज लगेगा')
  await tap(page, 'हाँ, यही कहा')
  await expect(page.getByText(/बिना चार्ज के कर दीजिए/)).toBeVisible()
  await expectOwnScript(page)
  await tap(page, 'फिर भी मना किया')
  await expect(step).toHaveText(/चिट्ठी/)
  await expectOwnScript(page)
  await tap(page, /चिट्ठी दे दी/)
  await expect(step).toHaveText(/तारीख/)
  await tap(page, 'कागज़ ले लिए')
  await page.getByRole('checkbox').check()
  await tap(page, 'सेव कीजिए')
  await expect(page.getByRole('heading', { name: '30 दिसंबर 2026' })).toBeVisible()
  await expectOwnScript(page)
})

test('the switch changes every word at once and is remembered', async ({ page }) => {
  await start(page, 'Hinglish')
  await expect(page.getByRole('heading', { name: 'Kal Aana' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi-Latn')
  await page.getByRole('link', { name: /Clerk aap baniye/ }).click()
  await expect(page.getByRole('heading', { name: 'Clerk aap baniye' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Clerk aap baniye' })).toBeVisible()
  await tap(page, 'Bhasha badliye')
  await page.getByRole('link', { name: 'हिंदी', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('heading', { name: 'क्लर्क आप बनिए' })).toBeVisible()
})

test("the user's own words reach the visit note as typed, even when the app has Hindi for them", async ({ page }) => {
  await page.route('**/api/match', r => r.fulfill({ json: { kind: 'one', cardId: 'dormant-charge' } }))
  await start(page)
  await page.getByRole('link', { name: 'बंद खाता चालू करना' }).click()
  await tap(page, /SBI, PNB/)
  for (const answer of [/^हाँ$/, /^नहीं$/, /^हाँ$/]) await tap(page, answer)
  await tap(page, 'अब बैंक में हूँ')
  await page.getByText(/क्लर्क की बात लिखिए/).click()
  await page.getByRole('textbox').fill('Charge lagega')
  await tap(page, 'ढूँढिए')
  await tap(page, 'हाँ, यही कहा')
  await page.getByRole('link', { name: /तारीख$/ }).click()
  await tap(page, 'मना कर दिया')
  await expect(page.getByLabel(/क्या बात हुई/)).toHaveValue('Charge lagega')
})

test('the branch list and both complaints are in Hindi', async ({ page }) => {
  await start(page)
  await page.getByRole('link', { name: 'बंद खाता चालू करना' }).click()
  await tap(page, /SBI, PNB/)
  for (const answer of [/^हाँ$/, /^नहीं$/, /^हाँ$/]) await tap(page, answer)
  await page.getByRole('link', { name: /तारीख$/ }).click()
  await tap(page, 'मना कर दिया')
  await tap(page, 'सेव कीजिए')
  await tap(page, 'शिकायत का ड्राफ़्ट बनाइए')
  await tap(page, 'लिस्ट से ब्रांच चुनिए')
  await page.getByRole('combobox', { name: 'बैंक' }).selectOption('Canara Bank')
  await page.getByRole('combobox', { name: 'राज्य' }).selectOption('Karnataka')
  await page.getByLabel(/पिन कोड/).fill('mysore')
  await expect(page.getByText(/ब्रांच मिलीं/)).toBeVisible()
  await expectOwnScript(page)
  await page.locator('.sheet').getByRole('listitem').first().getByRole('button').click()
  await tap(page, 'ड्राफ़्ट देखिए')
  await expect(page.getByLabel(/किस ईमेल पर/)).toHaveValue(/^cb\d{4,5}@canarabank\.com$/)
  await expectOwnScript(page)
  await tap(page, /मैंने बैंक को भेज दी/)
  await page.clock.setFixedTime(new Date('2026-12-28T10:00:00+05:30'))
  await page.reload()
  await tap(page, 'शिकायत का ड्राफ़्ट बनाइए')
  await tap(page, 'ड्राफ़्ट देखिए')
  await expect(page.getByLabel(/किस ईमेल पर/)).toHaveValue('hocss1@canarabank.com')
  await expectOwnScript(page)
})

const isStart = (page: Page) => expect(page.getByText('Choose your language')).toBeVisible()

test('the first screen asks for a language, and only once', async ({ page }) => {
  await page.goto('/')
  await isStart(page)
  await expect(page.locator('.tile')).toHaveCount(0)
  for (const { name } of LANGUAGES) await expect(page.getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: 'मराठी', exact: true }).click()
  await expect(page.locator('.tile')).toHaveCount(6)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'बँकेचे कोणते काम अडले आहे?' })).toBeVisible()
})

test('a language tapped before the scripts arrive is still chosen, and Back does not ask again', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(/_next\/static\/.*\.js/, async route => { await held; await route.continue() })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.locator('.tile').first()).toBeHidden()
  await page.getByRole('link', { name: 'मराठी', exact: true }).click()
  release()
  await expect(page.getByRole('heading', { name: 'बँकेचे कोणते काम अडले आहे?' })).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})

test('without a network, a language that is not saved says so and leaves the screen as it was', async ({ page }) => {
  await start(page)
  await expect(page.locator('.tile')).toHaveCount(6)
  await page.route(/_next\/static\/.*\.js/, r => r.abort())
  await tap(page, 'भाषा बदलिए')
  await page.getByRole('link', { name: 'मराठी', exact: true }).click()
  await expect(page.getByText(/यह भाषा अभी नहीं खुली/)).toBeVisible()
  await tap(page, 'वापस')
  await expect(page.getByRole('heading', { name: 'बैंक का कौन-सा काम अटका है?' })).toBeVisible()
})

test('a phone set to another language never flashes Hindi while the words load', async ({ page }) => {
  await start(page, 'मराठी')
  await expect(page.locator('.tile')).toHaveCount(6)
  let release = () => {}
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(/_next\/static\/.*\.js/, async route => { await held; await route.continue() })
  for (const path of ['/', '/clerk']) {
    await page.goto('about:blank')
    await page.goto(path, { waitUntil: 'commit' })
    await expect(page.getByRole('heading', { level: 1, includeHidden: true }).last()).toBeAttached()
    await expect(page.locator('main')).toHaveCSS('visibility', 'hidden')
  }
  release()
  await expect(page.getByRole('heading', { name: 'तुम्ही क्लार्क बना' })).toBeVisible()
})

for (const { id, name, tag } of LANGUAGES.filter(({ id }) => isLoaded(id))) {
  test(`${name}: an errand goes from the first screen to the complaint, all in its own words`, async ({ page }) => {
    const words: Record<string, string> = JSON.parse(readFileSync(`data/lang/${id}.json`, 'utf8'))
    const say = (key: Key, values: Record<string, string> = {}) =>
      words[key].replace(/\{(\w+)\}/g, (_, hole: string) => values[hole])
    const press = (key: Key) => page.getByRole('button', { name: say(key), exact: true }).click()
    const heading = (text: string) => expect(page.getByRole('heading', { name: text, exact: true })).toBeVisible()
    /** Nothing left in Hindi, Hinglish or English, and nothing wider than the phone. */
    async function check() {
      await expectOwnScript(page)
      if (id !== 'mr') expect(await page.locator('main').innerText()).not.toMatch(/\p{Script=Devanagari}/u)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    }
    await page.setViewportSize({ width: 320, height: 640 })
    const recordings: string[] = []
    page.on('request', request => { if (request.url().includes('/audio/')) recordings.push(request.url()) })

    await start(page, name)
    await heading(say('Bank ka kaunsa kaam atka hai?'))
    await expect(page.locator('html')).toHaveAttribute('lang', tag)
    await check()
    await page.getByRole('link', { name: say('Band account chalu karna') }).click()
    await page.getByRole('button', { name: /SBI, PNB/ }).click()
    for (const answer of ['Haan', 'Nahi', 'Haan'] as const) { await check(); await press(answer) }
    await heading(say('Ye papers saath le jaiye'))
    await check()
    await press('Ab bank mein hoon')
    await heading(say('Clerk ne kya kaha?'))
    await check()
    await press('Charge lagega')
    await press('Haan, yahi kaha')
    await expect(page.locator('.speech .say')).toHaveText(say('RBI ke niyam mein band account chalu karne ka koi charge nahi hai. Kripya bina charge ke kar dijiye.'))
    await expect(page.getByText('No charges shall be levied for activation of inoperative accounts.')).toBeVisible()
    await expect(page.getByRole('button', { name: say('Sunkar dekhiye') })).toBeVisible()
    expect(recordings.length).toBeGreaterThan(0)
    expect(recordings.every(url => url.includes(`/audio/${id}/`))).toBe(true)
    await check()
    await press('Phir bhi mana kiya')
    await heading(say('Branch ke liye letter'))
    await check()
    await press('Letter de diya, aage badhiye')
    await press('Papers le liye')
    await page.getByRole('checkbox').check()
    await check()
    await press('Save kijiye')
    // The order differs by language. check() below fails if the month is not in the language's own script.
    await expect(page.getByRole('heading', { name: /^(?=.*\b30\b)(?=.*\b2026\b)/ })).toBeVisible()
    await check()

    await page.clock.setFixedTime(new Date('2026-12-31T10:00:00+05:30'))
    await page.reload()
    await press('Complaint ka draft banaiye')
    await press('Draft dekhiye')
    await heading(say('Complaint ka draft'))
    await check()
    await page.getByRole('button', { name: say('Maine bank ko bhej di') }).click()
    await heading(say('Bank ko 30 din dijiye'))
    await check()
  })
}
