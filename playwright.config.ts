import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'test/browser',
  // The Chrome that is installed on the computer. GitHub's machines have it too, so there is no browser to download.
  use: { channel: 'chrome', screenshot: 'only-on-failure' },
})
