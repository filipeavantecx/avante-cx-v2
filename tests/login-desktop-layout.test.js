import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const source = fs.readFileSync(new URL('../src/pages/LoginPage.jsx', import.meta.url), 'utf8')
const css = fs.readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8')

test('desktop design includes approved sections and five modules', () => {
  for (const label of ['Sistema de Gestão','Financeiro','Clientes','Agenda','Processos','e muito +','Acesse sua conta']) {
    assert.ok(source.includes(label), label)
  }
  assert.match(css, /@media \(min-width: 981px\)/)
  assert.match(css, /#101033/)
  assert.match(css, /#e6defd/)
})
test('authentication protections preserved on the redesigned screen', () => {
  for (const name of ['completeMfa','mfaCode','verificarBiometria','entrarComBiometria','login(usuario, senha, remember)','orientarRecuperacao','showPassword']) {
    assert.ok(source.includes(name), name)
  }
  assert.match(source, /<form className="login-v2-card" onSubmit=\{submit\}>/)
  assert.match(source, /disabled=\{busy\}/)
})
test('mobile layout and previous visual asset remain available', () => {
  assert.ok(source.includes('/assets/login-avante-v2-visual.png'))
  assert.match(css, /@media \(max-width: 980px\)/)
  assert.ok(source.includes('login-mobile-title'))
})

test('desktop polish reduces watermark, lifts navigation modules and enlarges form', () => {
  assert.match(css, /width: clamp\(120px, 14vw, 205px\)/)
  assert.match(css, /height: 18%/)
  assert.match(css, /padding-bottom: clamp\(18px, 2\.7vh, 30px\)/)
  assert.match(css, /width: min\(610px, 100%\)/)
  assert.match(css, /min-height: 64px/)
})


test('desktop theme overlaps across the split without changing mobile', () => {
  assert.match(css, /Transição sobreposta do tema desktop/)
  assert.match(css, /\.login-v2-access::before\s*\{[\s\S]*?border-radius: 55% 0 0 55%/)
  assert.match(css, /\.login-v2-access::before\s*\{[\s\S]*?linear-gradient\(155deg/)
  assert.match(css, /\.login-v2-access\s*\{\s*z-index: 2;/)
  assert.match(css, /@media \(min-width: 981px\)/)
  assert.ok(source.includes('completeMfa'))
})


test('approved desktop variant uses continuous gradient instead of curved cutout', () => {
  assert.match(css, /Login desktop — modelo final aprovado/)
  assert.match(css, /\.login-v2-visual::before\s*\{[\s\S]*?background: linear-gradient\(90deg/)
  assert.match(css, /\.login-v2-access::before\s*\{\s*display: none;\s*content: none;/)
  assert.match(css, /\.login-v2-submit \+ \.login-v2-submit/)
  assert.match(css, /@media \(min-width: 981px\)/)
  assert.ok(source.includes('login-mobile-title'))
  assert.ok(source.includes('completeMfa'))
})


test('purple desktop background spans both panels and preserves light login card', () => {
  assert.match(css, /Login AVANTE desktop: fundo roxo unificado/)
  assert.match(css, /linear-gradient\(110deg, #130b38 0%, #24134e 42%, #352061 70%, #492979 100%\)/)
  assert.match(css, /\.login-v2-visual,\s*\.login-v2-access\s*\{\s*background: transparent;/)
  assert.match(css, /\.login-v2-visual::before,\s*\.login-v2-access::before\s*\{\s*display: none;/)
  assert.ok(source.includes('login-mobile-title'))
  assert.ok(source.includes('completeMfa'))
})
