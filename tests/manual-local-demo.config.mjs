import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'.',testMatch:'manual-local-demo.spec.mjs',workers:1,timeout:90000,use:{browserName:'chromium',acceptDownloads:true}})
