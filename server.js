import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const port = Number(process.env.PORT || 3000)
const dist = path.join(__dirname, 'dist')
const isLab = String(process.env.VITE_AVANTE_LAB_MODE || '').toLowerCase() === 'true'
const version = isLab ? '4.0.0-lab' : '4.0.0'
const systemName = isLab ? 'AVANTE CX V4 LAB' : 'AVANTE CX V4'
const environmentName = isLab ? 'isolado' : 'producao'
const environmentHeader = isLab ? 'v4-lab-isolated' : 'v4-production'

app.disable('x-powered-by')

const apiBase = String(process.env.VITE_AVANTE_API_BASE || '').trim()
let apiOrigin = ''
try {
  apiOrigin = apiBase ? new URL(apiBase).origin : ''
} catch {}

const connectSources = [
  "'self'",
  apiOrigin,
  'https://api-v4.avantecx.com.br',
  'https://api-v3.avantecx.com.br',
  'https://avante-cx-api-v4-production.up.railway.app',
  'https://viacep.com.br',
  'https://static.cloudflareinsights.com'
].filter(Boolean)

const csp = [
  "default-src 'self'",
  "script-src 'self' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  `connect-src ${[...new Set(connectSources)].join(' ')}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'"
].join('; ')

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Content-Security-Policy', csp)
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site')
  res.setHeader('X-AVANTE-Environment', environmentHeader)
  next()
})

app.use('/assets', express.static(path.join(dist, 'assets'), {
  index: false,
  immutable: true,
  maxAge: '1y',
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  }
}))

app.use(express.static(dist, { index: false, maxAge: '1h' }))

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    sistema: systemName,
    versao: version,
    ambiente: environmentName
  })
})

app.get(['/', '/index.html'], (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.sendFile(path.join(dist, 'index.html'))
})

app.use((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.sendFile(path.join(dist, 'index.html'))
})

app.listen(port, '0.0.0.0', () => {
  console.log(`${systemName} frontend ativo na porta ${port}`)
})
