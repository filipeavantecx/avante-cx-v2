import { defineConfig } from '@playwright/test'
export default defineConfig({
 testDir: '.',
 testMatch: 'ponto-periodo.e2e.mjs',
 workers: 1,
 retries: 0,
 timeout: 60000,
 use: {baseURL:'http://127.0.0.1:4177',browserName:'chromium',acceptDownloads:true},
 webServer: {
  command:'npm run dev -- --host 127.0.0.1 --port 4177 --strictPort',
  port:4177,
  reuseExistingServer:!process.env.CI,
  timeout:120000
 }
})
