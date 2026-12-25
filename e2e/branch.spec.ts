import { expect, test, type Page } from '@playwright/test'

test.use({ timezoneId: 'Asia/Kolkata', locale: 'en-IN' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00+05:30'))
  await page.route('**/api/**', r => r.abort())
  await page.route('**/branches/SBIN-RJ.json', r => r.fulfill({ json: [
    ['SBIN0099998', 'TEST NAGAR', 'SIKAR', 'STATION ROAD, SIKAR 332001'],
    ['SBIN0099999', 'TEST NAGAR EAST', 'SIKAR', 'MAIN BAZAR, SIKAR 332001'],
  ] }))
  await page.goto('/')
  await page.getByRole('link', { name: /Band account/ }).click()
  await tap(page, /SBI, PNB/)
  for (const answer of ['Haan', 'Nahi', 'Haan']) await page.getByRole('button', { name: answer, exact: true }).click()
})

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()
const letter = (page: Page) => page.locator('.sheet pre')

async function openList(page: Page, bank = 'State Bank of India') {
  await tap(page, 'Branch list se chuniye')
  await page.getByLabel('Bank', { exact: true }).selectOption(bank)
  await page.getByLabel('State').selectOption('Rajasthan')
}
async function pickBranch(page: Page) {
  await openList(page)
  await page.getByLabel(/PIN ya IFSC/).fill('test nagar')
  await tap(page, /^TEST NAGAR STATION/)
  await expect(page.getByRole('button', { name: 'Branch list se chuniye' })).toBeFocused()
}
async function refuse(page: Page) {
  await page.getByRole('link', { name: /Date$/ }).click()
  await tap(page, 'Mana kar diya')
  await tap(page, 'Save kijiye')
  await tap(page, 'Complaint ka draft banaiye')
}
/** What the email app would be given. */
async function email(page: Page) {
  const link = new URL((await page.getByRole('link', { name: 'Email app mein kholiye' }).getAttribute('href'))!)
  return { to: link.pathname, subject: link.searchParams.get('subject'), body: link.searchParams.get('body') }
}

test('a branch picked from the list addresses the letter and is remembered for the complaint', async ({ page }) => {
  await tap(page, 'Letter pehle se banaiye')
  await pickBranch(page)
  await expect(letter(page)).toContainText('State Bank of India, TEST NAGAR branch\nSTATION ROAD, SIKAR 332001\nIFSC: SBIN0099998')
  await page.reload()
  await expect(letter(page)).toContainText('IFSC: SBIN0099998')

  await refuse(page)
  await tap(page, 'Draft dekhiye')
  const sent = await email(page)
  expect(sent.to).toBe('sbi.99998@sbi.co.in')
  expect(sent.subject).toContain('Complaint about my request')
  expect(sent.body).toContain('STATION ROAD, SIKAR 332001')
})

test("a branch typed by hand has no guessed email, and the user's address is used", async ({ page }) => {
  await tap(page, 'Letter pehle se banaiye')
  await pickBranch(page)
  await page.getByLabel('Branch', { exact: true }).fill('Dusri')
  await expect(letter(page)).toContainText('Dusri branch')
  await expect(letter(page)).not.toContainText(/IFSC|STATION ROAD/)
  await refuse(page)
  await tap(page, 'Draft dekhiye')
  await expect(page.getByLabel('Kis email par bhejna hai')).toHaveValue('')
  await expect(page.getByRole('link', { name: 'Email app mein kholiye' })).toHaveCount(0)
  await page.getByLabel('Kis email par bhejna hai').fill('manager@example.com')
  expect((await email(page)).to).toBe('manager@example.com')
})

test('a bank typed by hand is not replaced by the one picked before', async ({ page }) => {
  await tap(page, 'Letter pehle se banaiye')
  await pickBranch(page)
  await page.getByLabel('Bank ka naam').fill('Gaon Bank')
  await tap(page, 'Branch list se chuniye')
  await expect(page.getByRole('combobox', { name: 'Bank', exact: true })).toHaveValue('')
  await expect(page.getByLabel('Bank ka naam')).toHaveValue('Gaon Bank')
})

test("an unsettled complaint goes on to the bank's complaint office the next day", async ({ page }) => {
  await refuse(page)
  await pickBranch(page)
  await tap(page, 'Draft dekhiye')
  await tap(page, /Maine bank ko bhej di/)
  await expect(page.getByText(/Branch se baat nahi bani/)).toHaveCount(0)

  await page.clock.setFixedTime(new Date('2027-01-05T10:00:00+05:30'))
  await page.reload()
  await expect(page.getByText(/Branch se baat nahi bani/)).toBeVisible()
  await tap(page, 'Complaint ka draft banaiye')
  await tap(page, 'Draft dekhiye')
  const sent = await email(page)
  expect(sent.to).toBe('customercare@sbi.co.in')
  expect(sent.body).toContain('On 25 December 2026 I sent the branch a written complaint.')
  await expect(page.getByRole('link', { name: 'Bank ka complaint page' })).toBeVisible()
  // The 30 days still count from the first complaint.
  await expect(page.getByText('25 January 2027')).toBeVisible()
  await expect(page.getByRole('button', { name: /Maine bank ko bhej di/ })).toHaveCount(0)
})

test('with no signal the list says so, and the branch can still be typed', async ({ page }) => {
  await page.route('**/branches/**', r => r.abort())
  await tap(page, 'Letter pehle se banaiye')
  await openList(page, 'Canara Bank')
  await expect(page.getByText(/Branch list nahi khuli/)).toBeVisible()
  await page.getByLabel('Branch', { exact: true }).fill('Sikar')
  await expect(letter(page)).toContainText('Sikar branch')
})
