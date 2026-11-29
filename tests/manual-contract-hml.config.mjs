import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'.',testMatch:['manual-contract-hml.spec.mjs','manual-contract-real-api.spec.mjs','protected-contract-current-api.spec.mjs','protected-contract-ui.spec.mjs'],timeout:90000,workers:1,
 use:{baseURL:'http://127.0.0.1:5173',browserName:'chromium',acceptDownloads:true,launchOptions:{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']}},
 webServer:{command:'npm run dev -- --host 127.0.0.1 --strictPort',url:'http://127.0.0.1:5173',reuseExistingServer:false,timeout:30000,env:{VITE_AVANTE_MANUAL_CONTRACT_HML:'true',VITE_AVANTE_PROTECTED_CONTRACT_HML:'true',VITE_AVANTE_API_BASE:'http://127.0.0.1:8765',VITE_AVANTE_MANUAL_HML_API_ORIGIN:'http://127.0.0.1:8765'}}
})
