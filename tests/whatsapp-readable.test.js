import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css=readFileSync(new URL('../src/pages/WhatsAppPage.css',import.meta.url),'utf8')
const jsx=readFileSync(new URL('../src/pages/WhatsAppPage.jsx',import.meta.url),'utf8')

test('bubble and contact text are explicitly readable on dark surfaces',()=>{
  assert.match(css,/\.wa-row\.in \.wa-bubble p,\.wa-row\.out \.wa-bubble p\s*\{[^}]*color:#fff/i)
  assert.match(css,/\.wa-bubble p[^}]*font-size:14px/i)
  assert.match(css,/\.wa-contact-copy b\s*\{[^}]*color:#fff/i)
  assert.match(css,/\.wa-contact-copy p\s*\{[^}]*color:#c5bac8/i)
  assert.match(css,/\.wa-chat-head b\s*\{[^}]*color:#fff/i)
  assert.match(css,/\.wa-kpis article strong\s*\{[^}]*color:#fff/i)
})

test('messages are displayed from the authenticated messages endpoint without a backend change',()=>{
  assert.match(jsx,/listarWhatsAppMensagens\(c\.wa_id\)/)
  assert.match(jsx,/conteudoParaLeitura\(m\.body\)/)
  assert.match(jsx,/b==='\[Mensagem\]'/)
  assert.match(jsx,/Conteúdo não disponibilizado pela API do WhatsApp/)
  assert.match(css,/\.wa-bubble-unavailable/)
  assert.match(jsx,/m\.message_at/)
})
