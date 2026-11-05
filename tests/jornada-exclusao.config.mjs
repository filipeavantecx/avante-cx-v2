import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'.',testMatch:'jornada-exclusao.e2e.mjs',workers:1,retries:0,timeout:60000,
 use:{browserName:'chromium',baseURL:'http://127.0.0.1:4181'},
 webServer:{command:'npm run dev -- --host 127.0.0.1 --port 4181 --strictPort',port:4181,reuseExistingServer:false,timeout:90000}
})
