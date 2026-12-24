import { expect, test, type Page } from '@playwright/test'

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

async function say(page: Page, words: string, result: object | 'fail') {
  await page.route('**/api/match', r => (result === 'fail' ? r.abort() : r.fulfill({ json: result })))
  await page.goto('/')
  await tap(page, /Band pada account/)
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
  await tap(page, /Clerk ne mana/)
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
  await tap(page, /Minimum balance ki penalty/)
  await tap(page, /Haan, yahi kaha/)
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
