import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarBusca } from '../src/utils/normalizarBusca.js'

test('busca ignora acentos e diferenca de caixa', () => {
  for (const [cadastro, pesquisa] of [
    ['José Antônio', 'jose antonio'],
    ['João', 'JOAO'],
    ['Márcia', 'marcia'],
    ['Conceição', 'conceicao'],
    ['Ângela', 'angela'],
    ['Cícero', 'CICERO'],
  ]) {
    assert.equal(normalizarBusca(cadastro).includes(normalizarBusca(pesquisa)), true)
  }
})

test('mantem suporte a consultas vazias e valores ausentes', () => {
  assert.equal(normalizarBusca(null), '')
  assert.equal(normalizarBusca(undefined), '')
  assert.equal(normalizarBusca('  José  '), 'jose')
})
