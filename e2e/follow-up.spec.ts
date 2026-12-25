import { expect, test, type Page } from '@playwright/test'

test.use({ timezoneId: 'Asia/Kolkata', locale: 'en-IN' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00+05:30'))
  await page.route('**/api/**', r => r.abort())
  await page.goto('/')
})

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()
/** The fourth step, which asks what happened at the branch until there is a visit to go on. */
const openDate = (page: Page) => page.getByRole('link', { name: /Date$/ }).click()

async function start(page: Page, errand: RegExp, answers: string[]) {
  await page.getByRole('link', { name: errand }).click()
  await tap(page, /SBI, PNB/)
  for (const answer of answers) await page.getByRole('button', { name: answer, exact: true }).click()
}
const startClaim = (page: Page) => start(page, /Guzre hue parent/, ['Haan', 'Haan', 'Nahi', 'Nahi', 'Main khud'])
const startDormant = (page: Page) => start(page, /Band account/, ['Haan', 'Nahi', 'Haan'])

test('the claim letter prints on one page, without the app around it', async ({ page }) => {
  await startClaim(page)
  await tap(page, 'Letter pehle se banaiye')
  await page.getByLabel('Aapka naam').fill('Meena Devi')
  await page.getByLabel('Branch ka address').fill('GROUND FLOOR, MAIN BAZAR ROAD, NEAR BUS STAND, '.repeat(5))
  await page.getByLabel('Account ke aakhri 4 ank').fill('123456')
  await page.getByLabel('Guzre hue account holder ka naam').fill('Ram Lal')
  await page.getByLabel('Kis date ko guzre').fill('2026-10-05')
  await expect(page.locator('.sheet pre')).toContainText('account ending 1234 of late Ram Lal, who died on 5 October 2026')

  await expect(page.getByText('Aap keh rahe hain ki aap bank mein darj nominee hain.')).toBeVisible()

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { name: 'Branch ke liye letter' })).toBeHidden()
  await expect(page.locator('body > pre')).toBeVisible()
  const pdf = (await page.pdf({ preferCSSPageSize: true })).toString('latin1')
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
})

test('the short letter can be copied by hand', async ({ page }) => {
  await startDormant(page)
  await tap(page, 'Letter pehle se banaiye')
  await tap(page, /chhota letter/)
  await expect(page.locator('.sheet pre')).toContainText('No activation charge.')
  await expect(page.locator('.sheet pre')).not.toContainText('For branch use')
})

test('written confirmation sets the date and gives a calendar file', async ({ page }) => {
  await startClaim(page)
  await openDate(page)
  await tap(page, 'Papers le liye')
  await page.getByRole('checkbox', { name: /saare papers poore/ }).check()
  await tap(page, 'Save kijiye')
  await expect(page.getByRole('heading', { name: '9 January 2027' })).toBeVisible()

  const download = page.waitForEvent('download')
  await tap(page, /Calendar mein/)
  expect((await download).suggestedFilename()).toBe('kal-aana-2027-01-09.ics')
  await page.reload()
  await expect(page.getByRole('heading', { name: '9 January 2027' })).toBeVisible()
})

test('missing papers join the list and set no date', async ({ page }) => {
  await startDormant(page)
  await openDate(page)
  await tap(page, 'Aur papers maange')
  await expect(page.getByRole('button', { name: 'Save kijiye' })).toBeDisabled()
  await page.getByLabel(/Kaunse papers/).fill('Cancelled cheque\n\nPhoto')
  await tap(page, 'Save kijiye')
  await expect(page.getByRole('checkbox', { name: 'Cancelled cheque' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Photo' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Calendar mein/ })).toHaveCount(0)
})

test('a refusal gives a draft the user sends, and then the Ombudsman dates', async ({ page }) => {
  await startDormant(page)
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await openDate(page)
  await tap(page, 'Mana kar diya')
  await tap(page, 'Save kijiye')
  await tap(page, 'Complaint ka draft banaiye')
  await tap(page, 'Draft dekhiye')
  await expect(page.getByText('Abhi bheja nahi gaya', { exact: false })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Draft' })).toHaveValue(/Para 210, RBI Business Conduct Directions, 2025/)
  await tap(page, /Maine bank ko bhej di/)
  await expect(page.getByText('25 January 2027')).toBeVisible()
  await expect(page.getByText('24 April 2027')).toBeVisible()

  await tap(page, /Complaint ki date galat hai/)
  await expect(page.getByText('25 January 2027')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Maine bank ko bhej di/ })).toBeVisible()
})

test('a complaint sent on an earlier day counts from that day', async ({ page }) => {
  await startDormant(page)
  await openDate(page)
  await tap(page, 'Mana kar diya')
  await page.getByLabel(/Kis din gaye/).fill('2026-12-20')
  await tap(page, 'Save kijiye')
  await tap(page, 'Complaint ka draft banaiye')
  await tap(page, 'Draft dekhiye')
  const sent = page.getByRole('button', { name: /Maine bank ko bhej di/ })
  for (const wrong of ['2026-12-19', '2026-12-26']) {
    await page.getByLabel(/Complaint kis din/).fill(wrong)
    await expect(sent).toBeDisabled()
  }
  await page.getByLabel(/Complaint kis din/).fill('2026-12-22')
  await sent.click()
  await expect(page.getByText('22 January 2027')).toBeVisible()
})

test('a missed date offers a complaint', async ({ page }) => {
  await startClaim(page)
  await openDate(page)
  await tap(page, 'Papers le liye')
  await page.getByRole('checkbox', { name: /saare papers poore/ }).check()
  await tap(page, 'Save kijiye')
  await expect(page.getByText(/Date nikal gayi/)).toHaveCount(0)
  await page.clock.setFixedTime(new Date('2027-01-10T10:00:00+05:30'))
  await page.reload()
  await expect(page.getByText(/Date nikal gayi/)).toBeVisible()
})

test('the note helper masks numbers, and a failure keeps what was typed', async ({ page }) => {
  let sent = ''
  await page.route('**/api/draft', r => {
    sent = r.request().postData() ?? ''
    return r.fulfill({ json: { visit: null } })
  })
  await startDormant(page)
  await openDate(page)
  await tap(page, 'Receipt nahi di')
  const note = page.getByLabel(/Kya baat hui/)
  await note.fill('khata 123456789012 ki receipt nahi di')
  await tap(page, /chhota aur saaf/)
  await expect(page.getByText(/Abhi nahi ho paya/)).toBeVisible()
  await expect(note).toHaveValue('khata 123456789012 ki receipt nahi di')
  expect(sent).toContain('[number]')
  expect(sent).not.toContain('123456')
})

test('a tidied note that comes late does not replace the note for another outcome', async ({ page }) => {
  let answer = () => {}
  const held = new Promise<void>(resolve => { answer = resolve })
  await page.route('**/api/draft', async r => {
    await held
    await r.fulfill({ json: { visit: { whatWasSaid: 'Purani baat', papersOffered: [], staffRole: null } } })
  })
  await startDormant(page)
  await openDate(page)
  await tap(page, 'Receipt nahi di')
  const note = page.getByLabel(/Kya baat hui/)
  await note.fill('receipt nahi di')
  await tap(page, /chhota aur saaf/)
  await tap(page, 'Wapas')
  await tap(page, 'Mana kar diya')
  await note.fill('manager ne mana kiya')
  const late = page.waitForResponse('**/api/draft')
  answer()
  await (await late).finished()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await expect(note).toHaveValue('manager ne mana kiya')
})

test('going back keeps a typed note, but not the refusal filled in for the user', async ({ page }) => {
  await startDormant(page)
  await tap(page, /Ab bank mein hoon/)
  await tap(page, 'Charge lagega')
  await tap(page, /Haan, yahi/)
  await openDate(page)
  const note = page.getByLabel(/Kya baat hui/)
  await tap(page, 'Mana kar diya')
  await expect(note).toHaveValue('Charge lagega')
  await tap(page, 'Wapas')
  await tap(page, 'Papers le liye')
  await expect(note).toHaveValue('')
  await note.fill('subah gaya tha')
  await tap(page, 'Wapas')
  await tap(page, 'Receipt nahi di')
  await expect(note).toHaveValue('subah gaya tha')
})

test('a typed future date cannot start the clock', async ({ page }) => {
  await startClaim(page)
  await openDate(page)
  await tap(page, 'Papers le liye')
  await page.getByRole('checkbox', { name: /saare papers poore/ }).check()
  await page.getByLabel(/Us par kaunsi date/).fill('2027-06-01')
  await expect(page.getByRole('button', { name: 'Save kijiye' })).toBeDisabled()
  await expect(page.getByText(/aaj ki ya usse pehle/)).toBeVisible()
})

test('a masked number in the tidied note asks to be filled in', async ({ page }) => {
  await page.route('**/api/draft', r => r.fulfill({
    json: { visit: { whatWasSaid: '[number] ko bulaya', papersOffered: [], staffRole: null } },
  }))
  await startDormant(page)
  await openDate(page)
  await tap(page, 'Mana kar diya')
  await page.getByLabel(/Kya baat hui/).fill('25-12-2026 ko bulaya')
  await tap(page, /chhota aur saaf/)
  await expect(page.getByText(/sahi date ya rakam/)).toBeVisible()
})

test('any case can be marked finished', async ({ page }) => {
  await startDormant(page)
  await openDate(page)
  await tap(page, 'Kaam ho gaya')
  await expect(page.getByText('Ye kaam poora ho gaya.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kaam ho gaya' })).toHaveCount(0)
})

test('a refusal to return property papers still sets the 30-day date', async ({ page }) => {
  await start(page, /Loan ke baad/, ['Haan', 'Haan', 'Haan', 'Haan'])
  await tap(page, /Ab bank mein hoon/)
  await tap(page, /Do-teen mahine/)
  await tap(page, /Haan, yahi kaha/)
  await openDate(page)
  await tap(page, 'Mana kar diya')
  await page.getByRole('checkbox', { name: /loan poora chuk gaya/ }).check()
  await page.getByLabel(/Loan kis date/).fill('2026-12-20')
  await tap(page, 'Save kijiye')
  await expect(page.getByRole('heading', { name: '19 January 2027' })).toBeVisible()
})

test('a letter for a parent who cannot come names both people', async ({ page }) => {
  await start(page, /Bank nahi aa sakte/, ['Haan', 'Nahi', 'Nahi', 'Nahi'])
  await tap(page, 'Letter pehle se banaiye')
  await page.getByLabel('Aapka naam').fill('Meena Devi')
  await page.getByLabel('Account holder ka naam').fill('Ram Lal')
  await expect(page.locator('.sheet pre')).toContainText('I am writing for Ram Lal')
  await expect(page.getByLabel('Kis date ko guzre')).toHaveCount(0)
})

test('a repayment date the rule does not cover is refused', async ({ page }) => {
  await start(page, /Loan ke baad/, ['Haan', 'Haan', 'Haan', 'Nahi'])
  await openDate(page)
  await tap(page, 'Mana kar diya')
  await page.getByRole('checkbox', { name: /loan poora chuk gaya/ }).check()
  await page.getByLabel(/Loan kis date/).fill('2019-05-01')
  await expect(page.getByRole('button', { name: 'Save kijiye' })).toBeDisabled()
  await expect(page.getByText(/1 November 2023 ya uske baad/)).toBeVisible()
  await page.getByLabel(/Loan kis date/).fill('2023-11-01')
  await expect(page.getByRole('button', { name: 'Save kijiye' })).toBeEnabled()
})
