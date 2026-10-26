import test from 'node:test'
import assert from 'node:assert/strict'
import { imprimirReciboRecebimento } from '../src/utils/reciboRecebimento.js'

function comJanela(prompts, callback) {
  let html = ''
  let aberturas = 0
  const original = globalThis.window
  globalThis.window = {
    prompt: () => prompts.shift(),
    open: () => {
      aberturas++
      return { document: { open() {}, write(s) { html += s }, close() {} }, focus() {}, print() {} }
    }
  }
  try { callback(); return { html, aberturas } }
  finally { globalThis.window = original }
}

const parcial = {
  fluxo_id: 'FLX-TESTE-001', tipo: 'ENTRADA', origem: 'CONTAS_RECEBER',
  valor: 125.5, data: '2026-10-26T10:00:00.000Z', forma_pagamento: 'PIX',
  descricao: 'Mensalidade'
}

test('emite recibo apenas do valor parcial efetivamente registrado', () => {
  const { html, aberturas } = comJanela(['AVANTE', ''], () =>
    assert.equal(imprimirReciboRecebimento(parcial, { cliente_nome: 'Cliente Teste', descricao: 'Serviço' }), true)
  )
  assert.equal(aberturas, 1)
  assert.match(html, /R\$\s*125,50/)
  assert.match(html, /26\/10\/2026/)
  assert.match(html, /Cliente Teste/)
  assert.match(html, /FLX-TESTE-001/)
})

test('impede recibo de lançamento não confirmado', () => {
  for (const valor of [null, { ...parcial, tipo: 'SAIDA' }, { ...parcial, valor: 0 },
    { ...parcial, origem: 'LANCAMENTO_MANUAL' }, { ...parcial, fluxo_id: '' }]) {
    assert.throws(() => imprimirReciboRecebimento(valor), /Recibo disponível/)
  }
})

test('escapa dados digitados antes de gerar HTML', () => {
  const { html } = comJanela(['Empresa <script>alert(1)</script>', ''], () =>
    imprimirReciboRecebimento({ ...parcial, descricao: '<img src=x onerror=alert(1)>' })
  )
  assert.ok(!html.includes('<script>alert(1)</script>'))
  assert.ok(!html.includes('<img src=x onerror=alert(1)>'))
  assert.match(html, /&lt;script&gt;/)
})

test('cancelamento pelo usuário não emite recibo', () => {
  const { aberturas } = comJanela([null], () =>
    assert.equal(imprimirReciboRecebimento(parcial), false)
  )
  assert.equal(aberturas, 0)
})
