import { expect, test, type Page } from '@playwright/test'

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

async function say(page: Page, words: string, result: object | 'fail') {
  await page.route('**/api/match', r => (result === 'fail' ? r.abort() : r.fulfill({ json: result })))
  await page.goto('/')
  await page.getByRole('link', { name: /Band account/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
  await tap(page, /Ab bank mein hoon/)
  await page.getByText(/Clerk ki baat likhiye/).click()
  await page.getByLabel(/Clerk ki baat likhiye/).fill(words)
  await tap(page, /^Dhoondhiye$/)
}

test('a certain match is still confirmed before the rule shows', async ({ page }) => {
  await say(page, 'do sau rupaye lagenge', { kind: 'one', cardId: 'dormant-charge' })
  await expect(page.getByText('do sau rupaye lagenge')).toBeVisible()
  await expect(page.getByText(/Para 210/)).toHaveCount(0)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
})

test('a likely match asks which of two was meant', async ({ page }) => {
  await say(page, 'paise do', { kind: 'two', cardIds: ['dormant-charge', 'dormant-penalty'] })
  await expect(page.getByRole('button', { name: /Home branch/ })).toHaveCount(0)
  await expect(page.getByText(/Para \d/)).toHaveCount(0)
  await tap(page, /Minimum balance ki penalty/)
  await expect(page.getByText(/Para 209/)).toBeVisible()
})

test('no match gives the not-sure sentence and no rule', async ({ page }) => {
  await say(page, 'aaj mausam accha hai', { kind: 'not-sure' })
  await expect(page.getByText(/^Pakka nahi pata/)).toBeVisible()
  await expect(page.getByText(/Para \d/)).toHaveCount(0)
})

test('words for another errand offer to switch', async ({ page }) => {
  await say(page, 'guarantor lao', { kind: 'switch', to: 'late-parent' })
  await tap(page, /Haan, wo kaam kholiye/)
  await expect(page.getByRole('heading', { name: /Guzre hue parent/ })).toBeVisible()
})

test('a failed match points to the list, with no error code', async ({ page }) => {
  await say(page, 'charge lagega', 'fail')
  await expect(page.getByText(/Neeche list se chuniye/)).toBeVisible()
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
})

test('the list stays usable during a slow search, and a tap wins over a late answer', async ({ page }) => {
  let answer = () => {}
  await say(page, 'kuch bhi', 'fail')
  await page.unroute('**/api/match')
  await page.route('**/api/match', async r => {
    await new Promise<void>(done => { answer = done })
    await r.fulfill({ json: { kind: 'not-sure' } })
  })
  await tap(page, /^Dhoondhiye$/)
  await expect(page.getByText(/Rule dhoondh rahe/)).toBeVisible()
  await tap(page, /^Charge lagega/)
  const late = page.waitForResponse('**/api/match')
  answer()
  await late
  await expect(page.getByRole('button', { name: /Haan, yahi kaha/ })).toBeVisible()
})

test('a match to a card that does not fit the user\'s answers is not shown', async ({ page }) => {
  await say(page, 'naya proof lao', { kind: 'one', cardId: 'kyc-all-docs' })
  await expect(page.getByText(/^Pakka nahi pata/)).toBeVisible()
})

test('an account number typed by mistake never leaves the phone', async ({ page }) => {
  const sent = page.waitForRequest('**/api/match')
  await say(page, 'khata 1234 5678 9012 par charge lagega', { kind: 'not-sure' })
  expect((await sent).postDataJSON().line).toBe('khata [number] par charge lagega')
})
