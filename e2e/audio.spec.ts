import { expect, test, type Page } from '@playwright/test'

const tap = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click()

/** Two seconds of silence, as a wav file. */
function silence(): Buffer {
  const samples = 16_000
  const wav = Buffer.alloc(44 + samples, 128)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + samples, 4); wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(8000, 28); wav.writeUInt16LE(1, 32); wav.writeUInt16LE(8, 34)
  wav.write('data', 36); wav.writeUInt32LE(samples, 40)
  return wav
}

async function openChargeAnswer(page: Page) {
  await page.goto('/')
  await page.getByRole('link', { name: /Band pada account/ }).click()
  await tap(page, /SBI, PNB/)
  await tap(page, /^Haan$/)
  await tap(page, /^Nahi$/)
  await tap(page, /^Haan$/)
  await tap(page, /Clerk ne mana/)
  await tap(page, /^Charge lagega/)
  await tap(page, /Haan, yahi kaha/)
  await expect(page.getByText(/Para 210/)).toBeVisible()
}

test('the sentence plays on request and can be stopped', async ({ page }) => {
  await page.route('**/audio/dormant-charge-self.mp3*', r => r.fulfill({ contentType: 'audio/wav', body: silence() }))
  await openChargeAnswer(page)
  await tap(page, /Sunkar dekhiye/)
  await tap(page, /Rokiye/)
  await expect(page.getByRole('button', { name: /Sunkar dekhiye/ })).toBeVisible()
  await tap(page, /Sunkar dekhiye/)
  await expect(page.getByRole('button', { name: /Rokiye/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sunkar dekhiye/ })).toBeVisible({ timeout: 4000 })
})

test('with no audio file there is no play button', async ({ page }) => {
  await page.route('**/audio/**', r => r.fulfill({ status: 404, contentType: 'text/html', body: 'no' }))
  const answered = page.waitForResponse('**/audio/**')
  await openChargeAnswer(page)
  await answered
  await expect(page.getByRole('button', { name: /Sunkar dekhiye/ })).toHaveCount(0)
})
