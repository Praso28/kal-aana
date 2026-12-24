import { expect, test } from '@playwright/test'
import data from '../data/cards.json' with { type: 'json' }

const paths: { errand: string; open: RegExp; answers: string[]; hidden: string[] }[] = [
  { errand: 'dormant', open: /Band pada account/, answers: ['Haan', 'Nahi', 'Haan'], hidden: [] },
  { errand: 'kyc', open: /KYC update/, answers: ['Nahi', 'Nahi', 'Nahi', 'Nahi'], hidden: ['kyc-address'] },
  { errand: 'kyc', open: /KYC update/, answers: ['Nahi', 'Nahi', 'Nahi', 'Haan'], hidden: ['kyc-all-docs'] },
  { errand: 'zero-balance', open: /Zero balance/, answers: ['Nahi', 'Haan', 'Haan'], hidden: [] },
  { errand: 'property-papers', open: /Loan ke baad/, answers: ['Haan', 'Haan', 'Haan', 'Nahi'], hidden: [] },
  { errand: 'parent-cant-come', open: /Bank nahi aa sakte/, answers: ['Haan', 'Nahi', 'Nahi', 'Nahi'], hidden: ['parent-mark'] },
  { errand: 'parent-cant-come', open: /Bank nahi aa sakte/, answers: ['Haan', 'Nahi', 'Nahi', 'Haan'], hidden: ['parent-thumb'] },
  { errand: 'late-parent', open: /Guzre hue parent/, answers: ['Haan', 'Haan', 'Nahi', 'Nahi', 'Main khud'], hidden: [] },
]

for (const { errand, open, answers, hidden } of paths) {
  test(`${errand}${hidden.length ? ` without ${hidden.join(', ')}` : ''}: every listed refusal leads to its own sentence and quote`, async ({ page }) => {
    await page.route('**/api/**', r => r.abort())
    await page.goto('/')
    await page.getByRole('button', { name: open }).click()
    await page.getByRole('button', { name: /SBI, PNB/ }).click()
    for (const answer of answers) await page.getByRole('button', { name: answer, exact: true }).click()
    await page.getByRole('button', { name: /Clerk ne mana/ }).click()

    for (const card of data.cards.filter(c => c.errand === errand && !hidden.includes(c.id))) {
      await page.getByRole('button', { name: card.clerkLine, exact: true }).click()
      await page.getByRole('button', { name: /Haan, yahi kaha/ }).click()
      await expect(page.getByText(card.say.self, { exact: true })).toBeVisible()
      await expect(page.getByText(card.quote)).toBeVisible()
      await page.getByRole('button', { name: /Clerk ne kuch aur kaha/ }).click()
    }
  })
}
