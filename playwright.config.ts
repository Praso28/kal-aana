import { defineConfig, devices } from '@playwright/test'

const baseURL = 'http://localhost:3100'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 10_000,
  use: {
    ...devices['Pixel 7'],
    baseURL,
    // The older tests read the Hinglish text. e2e/language.spec.ts covers Hindi, which is what a new visitor sees.
    storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: 'kal-aana-lang', value: 'hinglish' }] }] },
    // Only offline.spec.ts needs the service worker. Elsewhere it would hide requests from page.route.
    serviceWorkers: 'block',
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  webServer: {
    command: 'npm run build && npm run start -- -p 3100',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
