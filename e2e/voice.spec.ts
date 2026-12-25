import { expect, test, type Page } from '@playwright/test'

test.use({
  launchOptions: {
    executablePath: process.env.CHROME_PATH,
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
})

const HOLD = /Dabaye rakhiye/
const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

async function openRefusals(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: /Band pada account/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
  await tap(page, /Clerk ne mana/)
}

async function hold(page: Page, ms: number) {
  await page.getByRole('button', { name: HOLD }).hover()
  await page.mouse.down()
  if (ms > 500) await expect(page.getByRole('button', { name: /Sun raha hoon/ })).toBeVisible()
  await page.waitForTimeout(ms)
  await page.mouse.up()
}

const chargeCard = (page: Page) => page.getByRole('button', { name: /^Charge lagega/ })

async function finishByTapping(page: Page) {
  await chargeCard(page).click()
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
}

test('a spoken line can be corrected before it is matched', async ({ page }) => {
  const matched: unknown[] = []
  await page.route('**/api/transcribe', async route => {
    expect(route.request().headers()['content-type']).toContain('multipart/form-data')
    await route.fulfill({ json: { text: 'charge lagta' } })
  })
  await page.route('**/api/match', async route => {
    matched.push(route.request().postDataJSON())
    await route.fulfill({ json: { kind: 'one', cardId: 'dormant-charge' } })
  })
  await openRefusals(page)
  await hold(page, 900)
  const text = page.getByLabel(/Aapne kaha/)
  await expect(text).toHaveValue('charge lagta')
  expect(matched).toEqual([])

  await text.fill(' ')
  await expect(page.getByRole('button', { name: /Sahi hai/ })).toBeDisabled()
  await text.fill('charge lagega')
  await tap(page, /Sahi hai/)
  await expect.poll(() => matched).toEqual([{ line: 'charge lagega', errand: 'dormant' }])
  await expect(page.getByText(/Para 210/)).toHaveCount(0)
})

test('with the microphone blocked, tapping still finishes', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied', 'NotAllowedError'))
  })
  await openRefusals(page)
  await page.getByRole('button', { name: HOLD }).hover()
  await page.mouse.down()
  await expect(page.getByText(/Mic nahi khula/)).toBeVisible()
  await page.mouse.up()
  await finishByTapping(page)
})

test('when the service fails, tapping still finishes and no error code shows', async ({ page }) => {
  await page.route('**/api/transcribe', route => route.fulfill({ status: 503, json: { error: 'unavailable' } }))
  await openRefusals(page)
  await hold(page, 900)
  await expect(page.getByText(/Awaaz samajh nahi aayi/)).toBeVisible()
  await expect(page.getByText(/503|unavailable/)).toHaveCount(0)
  await finishByTapping(page)
})

test('silence is not matched', async ({ page }) => {
  await page.route('**/api/transcribe', route => route.fulfill({ json: { text: '' } }))
  await openRefusals(page)
  await hold(page, 900)
  await expect(page.getByText(/Awaaz samajh nahi aayi/)).toBeVisible()
})

test('a quick tap asks the user to keep holding', async ({ page }) => {
  await openRefusals(page)
  await hold(page, 50)
  await expect(page.getByText(/Button dabaye rakhiye aur/)).toBeVisible()
})

test('the keyboard can start and stop a recording', async ({ page }) => {
  await page.route('**/api/transcribe', route => route.fulfill({ json: { text: 'kal aana' } }))
  await openRefusals(page)
  await page.getByRole('button', { name: HOLD }).press('Enter')
  const listening = page.getByRole('button', { name: /Sun raha hoon/ })
  await expect(listening).toBeVisible()
  await page.waitForTimeout(700)
  await listening.press('Enter')
  await expect(page.getByLabel(/Aapne kaha/)).toHaveValue('kal aana')
})
