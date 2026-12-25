import { expect, test, type Page } from '@playwright/test'

const tap = (page: Page, name: RegExp) => page.getByRole('button', { name }).click()

test('an errand can be opened after the network drops', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await context.setOffline(true)
  await page.getByRole('link', { name: /Band pada account/ }).click()
  await expect(page.getByRole('heading', { name: /Kaunsa bank/ })).toBeVisible()
})

test('a bank outside the rules gets no paper list', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Guzre hue parent/ }).click()
  await tap(page, /Co-operative/)
  await expect(page.getByText(/sirf commercial banks/)).toBeVisible()
  await expect(page.getByRole('checkbox')).toHaveCount(0)
})

test('a surviving joint holder is not told the clerk is right', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Guzre hue parent/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await expect(page.getByRole('button', { name: /Jawab badliye/ })).toBeVisible()
  await expect(page.getByText(/Clerk sahi hai/)).toHaveCount(0)
})

test('a saved case for an errand this build lacks does not break the home screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /KYC update/ }).click()
  await expect(page).toHaveURL(/\/case\//)
  await page.evaluate(() => {
    const cases = JSON.parse(localStorage.getItem('kal-aana')!)
    cases[0].errand = 'property-papers'
    localStorage.setItem('kal-aana', JSON.stringify(cases))
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Kal Aana' })).toBeVisible()
})
