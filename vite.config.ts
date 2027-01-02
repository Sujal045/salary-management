import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // While developing, the page runs on Vite and passes API calls to the Express server.
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    projects: [
      {
        test: {
          name: 'server',
          include: ['{server,shared,sample-data}/**/*.test.ts'],
          // Starting PostgreSQL inside a test takes a few seconds, close to the usual limit of 5.
          testTimeout: 20_000,
          hookTimeout: 20_000,
        },
      },
      { test: { name: 'web', include: ['web/**/*.test.tsx'], environment: 'jsdom' } },
    ],
  },
})
