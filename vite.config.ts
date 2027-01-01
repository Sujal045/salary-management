import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    // While developing, the page runs on Vite and passes API calls to the Express server.
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    projects: [
      { test: { name: 'server', include: ['{server,shared,sample-data}/**/*.test.ts'] } },
      { test: { name: 'web', include: ['web/**/*.test.tsx'], environment: 'jsdom' } },
    ],
  },
})
