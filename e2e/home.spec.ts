import { expect, test, type Page } from '@playwright/test'

test('a first visit shows what the app does and leads to the demo without scrolling', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Clerk kahe')).toBeInViewport()
  await expect(page.getByText('Aap kahiye')).toBeInViewport()
  await expect(page.getByRole('link', { name: /Clerk aap baniye/ })).toBeInViewport()
})

test.describe('on the narrowest phones', () => {
  test.use({ viewport: { width: 320, height: 568 } })
  for (const path of ['/', '/clerk']) {
    test(`${path} fits without sideways scrolling`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    })
    test(`${path} fits with text at twice the size`, async ({ page }) => {
      await page.goto(path)
      await page.addStyleTag({ content: 'html { font-size: 200% }' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    })
  }
})
